import * as Sentry from '@sentry/node'
import type { Request, Response } from 'express'
import express from 'express'
import passport from 'passport'

import type {
  AnswerData,
  CourseData,
  LoginFailureState,
  RecommendationMetadata,
  UpdaterRunKind,
  UserSettings as UserSettingsType,
} from '../../common/types.ts'
import type { User } from '../../common/types.ts'
import {
  BackendLocaleQuerySchema,
  CoursePageClickSchema,
  FilterUsageSchema,
  FormSubmissionSchema,
  UserFeedbackSchema,
  UserSettingsSchema,
} from '../../common/validators.ts'
import { csrfProtection, generateCsrfToken } from '../middleware/csrf.ts'
import loginAsMiddleware from '../middleware/loginAs.ts'
import requireUser from '../middleware/requireUser.ts'
import { triggerUpdaterRun } from '../updater/manualRun.ts'
import { resolveBackendLocales } from '../util/backendLocales.ts'
import {
  GIT_SHA,
  IMAGE_SHA,
  IN_E2E,
  inDevelopment,
  inProduction,
  PACKAGE_VERSION,
  RELEASE_VERSION,
  UPDATER_CRON_ENABLED,
} from '../util/config.ts'
import { organisationCodeToUrn } from '../util/constants.ts'
import { allBackendLocaleKeys } from '../util/dbActions/backendLocales.ts'
import { enabledOrderedFilterConfigs } from '../util/dbActions/filterConfigs.ts'
import { allOrganisations, organisationsWithSupportedCodes } from '../util/dbActions/organisations.ts'
import { allRecommendationCodeRows } from '../util/dbActions/recommendationCodes.ts'
import { createUserFeedbackEntry } from '../util/dbActions/userFeedback.ts'
import { getUserSettings, updateUserSettings } from '../util/dbActions/users.ts'
import logger from '../util/logger.ts'
import { missingClaimsFromInfo } from '../util/loginClaims.ts'
import { codesForOrganisation, courseHasCustomCodeUrn } from '../util/organisationCourseRecommmendations.ts'
import { getCourseData, getRealisationsWithCourseUnitCodes } from '../util/recommender.ts'
import { getStudyData } from '../util/studydata.ts'
import { saveCoursePageClick, saveFilterUsage, saveUserVisitIfUnique } from '../util/userVisitHelpers.ts'
import { isAdmin, isSuperuser } from '../util/validations.ts'
import adminRouter from './admin.ts'
import debugRouter from './debugRouter.ts'

const router = express.Router({ mergeParams: true })

router.use(express.json())
router.use(loginAsMiddleware)
router.use(csrfProtection)

router.get('/csrf-token', (req, res) => {
  res.json({ csrfToken: generateCsrfToken(req, res) })
})

if (inDevelopment || IN_E2E) {
  router.use('/debug', requireUser, debugRouter)
}

router.use('/admin', requireUser, adminRouter)

if (UPDATER_CRON_ENABLED) {
  router.post('/updater/run', async (req, res) => {
    const runtype = (req.body?.runtype ?? 'full') as UpdaterRunKind
    if (runtype !== 'full' && runtype !== 'courses') {
      res.status(400).json({ message: 'Invalid runtype' })
      return
    }
    console.log(`updater started running (${runtype})`)
    const runRow = await triggerUpdaterRun('manual run', runtype)
    if (!runRow) {
      res.status(409).json({ message: 'A run is already in progress' })
      return
    }
    res.status(202).json(runRow)
  })
}

router.get('/version', requireUser, (req, res) => {
  res.json({
    gitSha: GIT_SHA,
    packageVersion: PACKAGE_VERSION,
    imageSha: IMAGE_SHA,
    releaseVersion: RELEASE_VERSION,
  })
})

router.get('/filter-config', requireUser, async (req, res) => {
  const filters = await enabledOrderedFilterConfigs()
  res.json(filters)
})

router.get('/backend-locales', requireUser, async (req, res) => {
  const parsed = BackendLocaleQuerySchema.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid query', errors: parsed.error.flatten() })
    return
  }

  const keys = await allBackendLocaleKeys()
  const locales = resolveBackendLocales(keys, {
    organisationCode: parsed.data.organisation ?? '',
    lang: parsed.data.lang ?? '',
    primaryLanguage: parsed.data.primaryLanguage ?? '',
    primaryLanguageSpecification: parsed.data.primaryLanguageSpecification ?? '',
  })

  res.json({ locales })
})

router.get('/organisations/supported', requireUser, async (req, res) => {
  const organisationCodes: string[] = Object.keys(organisationCodeToUrn)
  const organisations = await organisationsWithSupportedCodes(organisationCodes)
  res.json(organisations)
})

router.get('/organisations/integrated', requireUser, async (req, res) => {
  const organisationsWithIntegratedStudies = []
  const organisationCodes = Object.keys(organisationCodeToUrn)
  const recommendationCodes = await allRecommendationCodeRows()
  for (const code of organisationCodes) {
    const organisationCourseCodes = codesForOrganisation(recommendationCodes, code)
    const courseData = await getRealisationsWithCourseUnitCodes(organisationCourseCodes)
    const integratedCourses = courseData.filter(c => courseHasCustomCodeUrn(c, 'kks-int'))
    if (integratedCourses.length > 0) {
      organisationsWithIntegratedStudies.push(code)
    }
  }
  res.json(organisationsWithIntegratedStudies)
})

router.post('/form/coursedata', requireUser, async (req, res: Response<CourseData[]>) => {
  const submission = FormSubmissionSchema.parse(req.body)

  const result = await getCourseData(submission.answerData as AnswerData)
  return res.json(result)
})

router.post('/feedback', requireUser, async (req, res) => {
  const feedback = UserFeedbackSchema.parse(req.body)
  const user = req.user as User
  const email = feedback.sendContactEmail ? (user.email ?? undefined) : undefined
  await createUserFeedbackEntry(
    feedback.textFeedback,
    feedback.stars,
    new Date(),
    feedback.recommendationMetadata as RecommendationMetadata,
    feedback.appVersion,
    email
  )

  res.json({ status: 'success' })
})

router.post('/stats/course-click', requireUser, async (req, res) => {
  const { courseId } = CoursePageClickSchema.parse(req.body)
  await saveCoursePageClick(req.user as User, courseId)
  res.json({ status: 'success' })
})

router.post('/stats/filter-usage', requireUser, async (req, res) => {
  const { selections } = FilterUsageSchema.parse(req.body)
  await saveFilterUsage(req.user as User, selections)
  res.json({ status: 'success' })
})

const MISSING_SESSION_STATE = 'did not find expected authorization request details in session'

const isMissingSessionState = (error: unknown): boolean =>
  error instanceof Error && error.message.includes(MISSING_SESSION_STATE)

const reportLoginError = (error: unknown, req: Request) => {
  logger.error('Login failed unexpectedly', {
    path: req.path,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  })

  Sentry.captureException(error)
}

const redirectWithFailure = (req: Request, res: Response, failure: LoginFailureState) => {
  req.session.loginFailure = failure

  req.session.save(saveError => {
    if (saveError) {
      logger.error('Could not store the login failure on the session', {
        message: saveError instanceof Error ? saveError.message : String(saveError),
      })
      Sentry.captureException(saveError)
    }

    res.redirect('/')
  })
}

router.get('/login', (req, res, next) => {
  if (inProduction && !req.secure) {
    logger.error('Session cookie cannot be set: secure cookies are on but the request is not secure', {
      path: req.path,
      protocol: req.protocol,
      forwardedProto: req.get('x-forwarded-proto') ?? null,
      trustProxy: req.app.get('trust proxy'),
    })
  }

  passport.authenticate('oidc')(req, res, next)
})

router.get('/login/callback', (req, res, next) => {
  const authenticate = passport.authenticate('oidc', (error: unknown, user: Express.User | false, info: unknown) => {
    if (error && isMissingSessionState(error)) {
      logger.warn('OIDC callback arrived without session state', { path: req.path })
      redirectWithFailure(req, res, { reason: 'expired', missing: [] })
      return
    }

    if (error) {
      reportLoginError(error, req)
      redirectWithFailure(req, res, { reason: 'failed', missing: [] })
      return
    }

    if (!user) {
      const missing = missingClaimsFromInfo(info)
      const reason = missing.length > 0 ? 'incomplete' : 'failed'
      redirectWithFailure(req, res, { reason, missing })
      return
    }

    req.logIn(user, loginError => {
      if (loginError) {
        reportLoginError(loginError, req)
        redirectWithFailure(req, res, { reason: 'failed', missing: [] })
        return
      }

      res.redirect('/')
    })
  })

  authenticate(req, res, next)
})

router.get('/login/failure', (req, res) => {
  res.json(req.session.loginFailure ?? null)
})

router.get('/user', requireUser, async (req, res) => {
  const user = req.user as User
  await saveUserVisitIfUnique(user)

  const adminStatus = isAdmin(user)
  const superuserStatus = isSuperuser(user)
  const returnData: User = {
    ...user,
    isAdmin: adminStatus,
    isSuperuser: superuserStatus,
  }

  res.json(returnData)
})

router.get('/user/settings', requireUser, async (req, res) => {
  const user = req.user as User
  const settings = await getUserSettings(user.id)
  if (settings) {
    res.json(settings)
  } else {
    const newSettings = await updateUserSettings(user.id, { educationLanguage: '' })
    res.json(newSettings)
  }
})

router.post('/user/settings', requireUser, async (req, res) => {
  const user = req.user as User
  const settings = UserSettingsSchema.parse(req.body) as UserSettingsType
  const updated = await updateUserSettings(user.id, settings)
  res.json(updated)
})

router.get('/user/studydata', requireUser, async (req, res) => {
  const studydata = await getStudyData(req.user as User)

  res.json(studydata)
})

router.get('/organisations', requireUser, async (req, res) => {
  const organisations = await allOrganisations()
  res.json(organisations)
})

router.get('/fail', async (_req, res) => {
  res.json({
    message: 'Login failed',
  })
})

router.get('/logout', requireUser, (req, res, next) => {
  req.logout(err => {
    if (err) return next(err)
    res.redirect('/')
  })
})

export default router
