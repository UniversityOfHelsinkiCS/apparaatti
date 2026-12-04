import { createHash } from 'node:crypto'

import type { APIRequestContext } from '@playwright/test'

import { expect, test } from './fixtures'

const hashOf = (id: string) => createHash('sha256').update(id).digest('hex')

const rangeAround = (now: number) => {
  const start = new Date(now - 24 * 60 * 60 * 1000).toISOString()
  const end = new Date(now + 24 * 60 * 60 * 1000).toISOString()
  return `start=${start}&end=${end}&groupBy=day`
}

const visitCountFor = async (request: APIRequestContext, id: string) => {
  const visits = await (await request.get('/api/debug/visits')).json()
  return visits.byVisitor[hashOf(id)]?.count ?? 0
}

test.describe.configure({ mode: 'serial' })

test('a student visit is recorded and reaches the admin stats', async ({ userRequest, request, e2eUserId }) => {
  expect((await userRequest.get('/api/user')).status()).toBe(200)

  expect(await visitCountFor(request, e2eUserId)).toBeGreaterThan(0)

  const stats = await (await request.get(`/api/admin/stats?${rangeAround(Date.now())}`)).json()
  expect(stats.total.visitors.length).toBeGreaterThan(0)
  expect(stats.groups.length).toBeGreaterThan(0)
})

test('returning within the same hour does not add another visit', async ({ userRequest, request, e2eUserId }) => {
  const before = await visitCountFor(request, e2eUserId)

  await userRequest.get('/api/user')
  await userRequest.get('/api/user')

  expect(await visitCountFor(request, e2eUserId)).toBe(before)
})

test('an admin visit is recorded flagged as admin', async ({ adminRequest, request, e2eUserId }) => {
  await adminRequest.get('/api/user')

  const { visits } = await (await request.get('/api/debug/visits')).json()
  const adminVisits = visits.filter(
    (visit: { visitorHashHex: string; isAdmin: boolean }) => visit.visitorHashHex === hashOf(e2eUserId) && visit.isAdmin
  )
  expect(adminVisits.length).toBeGreaterThan(0)
})

test('a grouping the schema does not allow is refused without leaking the failure', async ({ request }) => {
  const response = await request.get(
    `/api/admin/stats?${rangeAround(Date.now()).replace('groupBy=day', 'groupBy=fortnight')}`
  )

  expect(response.status()).toBe(400)

  const body = await response.json()
  expect(body.message).toBe('Invalid input')
  expect(body.stack).toBeUndefined()
  expect(JSON.stringify(body)).not.toContain('node_modules')
})

const clickerCount = async (request: APIRequestContext) => {
  const stats = await (await request.get(`/api/admin/stats?${rangeAround(Date.now())}`)).json()
  return stats.total.clickers.reduce((sum: number, group: { count: number }) => sum + group.count, 0)
}

const filterUsageStats = async (request: APIRequestContext, query = '') => {
  const response = await request.get(`/api/admin/stats/filters?${rangeAround(Date.now())}${query}`)
  return response.json()
}

const studyPlaceOptionIds = (stats: { total: { filters: { filterId: string; options: { optionId: string }[] }[] } }) =>
  stats.total.filters.find(usage => usage.filterId === 'study-place')?.options.map(option => option.optionId) ?? []

test('an admin course page click is left out unless admins are included', async ({ adminRequest, request }) => {
  const before = await clickerCount(request)

  const response = await adminRequest.post('/api/stats/course-click', { data: { courseId: 'e2e-course' } })

  expect(response.status()).toBe(200)
  expect(await clickerCount(request)).toBe(before)
})

test('a student course page click reaches the conversion stats', async ({ userRequest, request }) => {
  const response = await userRequest.post('/api/stats/course-click', { data: { courseId: 'e2e-course' } })
  expect(response.status()).toBe(200)

  const stats = await (await request.get(`/api/admin/stats?${rangeAround(Date.now())}`)).json()
  expect(await clickerCount(request)).toBeGreaterThan(0)
  expect(stats.groups.every((group: { clickers: unknown }) => Array.isArray(group.clickers))).toBe(true)
})

test('a course page click without a course id is refused', async ({ userRequest }) => {
  const response = await userRequest.post('/api/stats/course-click', { data: {} })

  expect(response.status()).toBe(400)
})

test('a student filter selection reaches the filter usage stats', async ({ userRequest, request }) => {
  const selections = [{ filterId: 'study-place', optionId: 'online' }]
  const response = await userRequest.post('/api/stats/filter-usage', { data: { selections } })
  expect(response.status()).toBe(200)

  const stats = await filterUsageStats(request)
  const studyPlace = stats.total.filters.find((usage: { filterId: string }) => usage.filterId === 'study-place')
  expect(studyPlace.users).toBeGreaterThan(0)
  expect(studyPlace.options.map((option: { optionId: string }) => option.optionId)).toContain('online')
  expect(stats.total.visitors).toBeGreaterThan(0)
})

test('a selection for a filter that does not exist is dropped', async ({ userRequest, request }) => {
  const selections = [{ filterId: 'e2e-no-such-filter', optionId: 'x' }]
  await userRequest.post('/api/stats/filter-usage', { data: { selections } })

  const stats = await filterUsageStats(request)
  const filterIds = stats.total.filters.map((usage: { filterId: string }) => usage.filterId)
  expect(filterIds).not.toContain('e2e-no-such-filter')
})

test('admin filter usage only shows up with includeAdmins', async ({ adminRequest, request }) => {
  const selections = [{ filterId: 'study-place', optionId: 'e2e-admin-only' }]
  const response = await adminRequest.post('/api/stats/filter-usage', { data: { selections } })
  expect(response.status()).toBe(200)

  expect(studyPlaceOptionIds(await filterUsageStats(request))).not.toContain('e2e-admin-only')
  expect(studyPlaceOptionIds(await filterUsageStats(request, '&includeAdmins=true'))).toContain('e2e-admin-only')
})

test('filter usage stats carry the previous range', async ({ request }) => {
  const stats = await filterUsageStats(request)

  expect(typeof stats.previous.visitors).toBe('number')
  expect(Array.isArray(stats.previous.filters)).toBe(true)
})

test('a range that predates every visit reports no visitors', async ({ request }) => {
  const start = new Date('2020-01-01T00:00:00.000Z').toISOString()
  const end = new Date('2020-01-02T00:00:00.000Z').toISOString()

  const stats = await (await request.get(`/api/admin/stats?start=${start}&end=${end}&groupBy=day`)).json()

  expect(stats.total.visitors).toEqual([])
})
