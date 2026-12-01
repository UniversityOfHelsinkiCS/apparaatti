import type { NextFunction, Request, Response } from 'express'
import type { UserinfoResponse } from 'openid-client'

import type { User } from '../../common/types'
import UserModel from '../db/models/user.ts'
import { IN_E2E } from '../util/config.ts'
import { loginClaims } from '../util/loginClaims.ts'

const mockUser: User = {
  id: 'hy-hlo-135753688',
  username: 'hy-hlo-testuser',
  language: 'fi',
  isAdmin: true,
  hyGroupCn: ['grp-toska', 'hy-kielikeskus-employees'],
  studentNumber: null,
  email: 'grp-toska@helsinki.fi',
}

const E2E_USER_ID_PATTERN = /^e2e-worker-\d+$/
const ensuredE2eUserIds = new Set<string>()

const e2eUserIdFromHeader = (req: Request) => {
  if (!IN_E2E) return null

  const header = req.get('x-e2e-user')
  if (!header || !E2E_USER_ID_PATTERN.test(header)) return null

  return header
}

const e2eGroups = (req: Request): string[] => {
  const groups = mockUser.hyGroupCn ?? []
  if (!IN_E2E) return groups

  const role = req.get('x-e2e-role')
  if (role === 'user') return []
  if (role === 'admin') return groups.filter(group => group !== 'grp-toska')

  return groups
}

const isIncompleteRole = (role: string | undefined) => {
  if (role === 'no-sisuid') return true
  if (role === 'no-uid') return true
  if (role === 'no-first-name') return true
  if (role === 'no-last-name') return true

  return false
}

const claimsWithoutRole = (role: string | undefined, id: string) => {
  const claims: Record<string, unknown> = {
    hyPersonSisuId: id,
    uid: id,
    given_name: 'Testi',
    family_name: 'Kayttaja',
    hyGroupCn: mockUser.hyGroupCn ?? undefined,
    email: mockUser.email ?? undefined,
  }

  if (role === 'no-sisuid') delete claims.hyPersonSisuId
  if (role === 'no-uid') delete claims.uid
  if (role === 'no-first-name') delete claims.given_name
  if (role === 'no-last-name') delete claims.family_name

  return claims
}

const ensureE2eUserRow = async (id: string) => {
  if (ensuredE2eUserIds.has(id)) return

  await UserModel.upsert({
    id,
    username: id,
    firstNames: 'Testi',
    lastName: 'Kayttaja',
    language: mockUser.language ?? undefined,
    hyGroupCn: mockUser.hyGroupCn ?? undefined,
    studentNumber: '012345678',
  })
  ensuredE2eUserIds.add(id)
}

const mockUserMiddleware = async (req: Request, _: Response, next: NextFunction) => {
  if (req.path.includes('/login')) return next()

  const role = req.get('x-e2e-role')
  const e2eUserId = e2eUserIdFromHeader(req)

  if (IN_E2E && role === 'anonymous') {
    delete req.session.loginFailure
    return next()
  }

  if (IN_E2E && e2eUserId && isIncompleteRole(role)) {
    const { user, missing } = loginClaims(claimsWithoutRole(role, e2eUserId) as UserinfoResponse)

    if (!user) {
      req.session.loginFailure = { reason: 'incomplete', missing }
      return next()
    }

    delete req.session.loginFailure
    await ensureE2eUserRow(e2eUserId)
    req.user = { ...mockUser, id: user.id, username: user.username, hyGroupCn: user.hyGroupCn ?? [] }

    return next()
  }

  if (!e2eUserId) {
    req.user = mockUser
    return next()
  }

  await ensureE2eUserRow(e2eUserId)
  req.user = { ...mockUser, id: e2eUserId, username: e2eUserId, hyGroupCn: e2eGroups(req) }

  return next()
}

export default mockUserMiddleware
