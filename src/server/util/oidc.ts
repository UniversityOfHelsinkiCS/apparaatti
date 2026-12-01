import * as Sentry from '@sentry/node'
import * as openidClient from 'openid-client'
import passport from 'passport'

import type { MissingClaim } from '../../common/types.ts'
import User from '../db/models/user.ts'
import { OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, OIDC_ISSUER, OIDC_REDIRECT_URI } from './config.ts'
import logger from './logger.ts'
import { loginClaims } from './loginClaims.ts'

const params = {
  scope: 'openid profile email',
  claims: {
    id_token: {
      uid: { essential: true },
      hyPersonSisuId: { essential: true },
      given_name: { essential: true },
      family_name: { essential: true },
      schacDateOfBirth: { essential: true },
      email: { essential: true },
      hyGroupCn: { essential: true },
    },
    userinfo: {
      uid: { essential: true },
      hyPersonSisuId: { essential: true },
      given_name: { essential: true },
      family_name: { essential: true },
      schacDateOfBirth: { essential: true },
      email: { essential: true },
      hyGroupCn: { essential: true },
    },
  },
}

const getClient = async () => {
  const issuer = await openidClient.Issuer.discover(OIDC_ISSUER)

  const client = new issuer.Client({
    client_id: OIDC_CLIENT_ID,
    client_secret: OIDC_CLIENT_SECRET,
    redirect_uris: [OIDC_REDIRECT_URI],
    response_types: ['code'],
  })

  return client
}

const reportIncompleteLogin = (missing: MissingClaim[], userinfo: openidClient.UserinfoResponse) => {
  logger.warn('OIDC login rejected: incomplete user data', { missing })

  Sentry.captureMessage('OIDC login rejected: incomplete user data', {
    level: 'warning',
    extra: {
      missing,
      uid: typeof userinfo.uid === 'string' ? userinfo.uid : null,
      hyPersonSisuId: typeof userinfo.hyPersonSisuId === 'string' ? userinfo.hyPersonSisuId : null,
    },
  })
}

const verifyLogin = async (
  _tokenSet: openidClient.TokenSet,
  userinfo: openidClient.UserinfoResponse,
  done: (err: any, user?: unknown, info?: unknown) => void
) => {
  try {
    const { user, missing } = loginClaims(userinfo)

    if (!user) {
      reportIncompleteLogin(missing, userinfo)
      done(null, false, { missing })
      return
    }

    if (missing.length > 0) {
      logger.warn('OIDC login with incomplete user data', { missing, username: user.username })
    }

    const now = new Date()
    await User.upsert({ ...user, createdAt: now, updatedAt: now })

    const sessionUser = { ...user, createdAt: now, updatedAt: now }

    done(null, { ...sessionUser, newUser: sessionUser })
  } catch (error) {
    done(error)
  }
}

const setupAuthentication = async () => {
  const client = await getClient()

  passport.serializeUser((user, done) => {
    return done(null, user)
  })

  passport.deserializeUser((obj: Express.User, done) => {
    return done(null, obj)
  })

  passport.use('oidc', new openidClient.Strategy({ client, params }, verifyLogin))
}

export default setupAuthentication
