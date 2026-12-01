import type * as openidClient from 'openid-client'

import type { MissingClaim } from '../../common/types.ts'

export type LoginUserRow = {
  id: string
  username: string
  hyGroupCn: string[] | undefined
  email: string | null
  language: string
}

export type LoginClaims = {
  user: LoginUserRow | null
  missing: MissingClaim[]
}

const claimString = (value: unknown): string | null => {
  if (typeof value !== 'string') return null

  const trimmed = value.trim()
  if (trimmed.length === 0) return null

  return trimmed
}

const claimStringArray = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined

  const entries = value.map(claimString).filter((entry): entry is string => entry !== null)
  if (entries.length === 0) return undefined

  return entries
}

export const loginClaims = (userinfo: openidClient.UserinfoResponse): LoginClaims => {
  const sisuid = claimString(userinfo.hyPersonSisuId)
  const uid = claimString(userinfo.uid)
  const firstNames = claimString(userinfo.given_name)
  const lastName = claimString(userinfo.family_name)

  const missing: MissingClaim[] = []
  if (!sisuid) missing.push('sisuid')
  if (!uid) missing.push('uid')
  if (!firstNames) missing.push('firstName')
  if (!lastName) missing.push('lastName')

  if (!sisuid || !uid) return { user: null, missing }

  const user = {
    id: sisuid,
    username: uid,
    hyGroupCn: claimStringArray(userinfo.hyGroupCn),
    email: claimString(userinfo.email),
    language: 'fi',
  }

  return { user, missing }
}

export const missingClaimsFromInfo = (info: unknown): MissingClaim[] => {
  if (typeof info !== 'object' || info === null || !('missing' in info)) return []

  const missing = (info as { missing: unknown }).missing
  if (!Array.isArray(missing)) return []

  return missing.filter((entry): entry is MissingClaim => typeof entry === 'string')
}
