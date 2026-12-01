import type { UserinfoResponse } from 'openid-client'
import { describe, expect, it } from 'vitest'

import { loginClaims, missingClaimsFromInfo } from '../server/util/loginClaims.ts'

const userinfo = (claims: Record<string, unknown>) => ({ sub: 'sub', ...claims }) as UserinfoResponse

const complete = {
  hyPersonSisuId: 'hy-hlo-135753688',
  uid: 'testuser',
  given_name: 'Testi',
  family_name: 'Kayttaja',
  hyGroupCn: ['grp-toska'],
  email: 'testi@helsinki.fi',
}

describe('loginClaims', () => {
  it('treats a whitespace-only sisuid as absent and refuses to build a row', () => {
    const { user, missing } = loginClaims(userinfo({ ...complete, hyPersonSisuId: '   ' }))

    expect(user).toBeNull()
    expect(missing).toEqual(['sisuid'])
  })

  it('lets a person in without a surname but still reports it as missing', () => {
    const { user, missing } = loginClaims(userinfo({ ...complete, family_name: undefined }))

    expect(missing).toEqual(['lastName'])
    expect(user?.id).toBe('hy-hlo-135753688')
    expect(user?.username).toBe('testuser')
  })

  it('reports every absent claim when login is blocked, not just the blocking ones', () => {
    const { user, missing } = loginClaims(userinfo({ hyGroupCn: ['grp-toska'] }))

    expect(user).toBeNull()
    expect(missing).toEqual(['sisuid', 'uid', 'firstName', 'lastName'])
  })

  it('drops a hyGroupCn that is not an array of strings instead of casting it through', () => {
    const { user } = loginClaims(userinfo({ ...complete, hyGroupCn: 'grp-toska' }))

    expect(user?.hyGroupCn).toBeUndefined()
  })
})

describe('missingClaimsFromInfo', () => {
  it('survives every shape passport can hand it', () => {
    expect(missingClaimsFromInfo(undefined)).toEqual([])
    expect(missingClaimsFromInfo({})).toEqual([])
    expect(missingClaimsFromInfo({ missing: 'sisuid' })).toEqual([])
    expect(missingClaimsFromInfo({ missing: ['sisuid', 'uid'] })).toEqual(['sisuid', 'uid'])
  })
})
