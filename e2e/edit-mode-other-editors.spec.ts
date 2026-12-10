import type { APIRequestContext, Page } from '@playwright/test'

import { expect, test } from './fixtures'

const EDITING_VERSION_KEY = 'apparaatti-filter-wording-version'
const SNAPSHOTS_PATH = '/api/admin/filter-config/snapshots'

let snapshotId: number
let snapshotName: string

const createSnapshot = async (request: APIRequestContext, name: string): Promise<number> => {
  const response = await request.post(SNAPSHOTS_PATH, {
    data: { name, description: 'e2e', base: { kind: 'published' }, mutations: { wordings: [] } },
  })
  expect(response.status()).toBe(201)
  return (await response.json()).id
}

const openInEditMode = async (page: Page) => {
  await page.addInitScript(([key, id]) => window.localStorage.setItem(key, id), [
    EDITING_VERSION_KEY,
    String(snapshotId),
  ] as const)
  await page.goto('/')
  await expect(page.getByTestId('filter-edit-mode-overlay')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ request, e2eUserId }) => {
  snapshotName = `e2e-other-editors-${e2eUserId}`
  snapshotId = await createSnapshot(request, snapshotName)
})

test.afterAll(async ({ request }) => {
  await request.delete(`${SNAPSHOTS_PATH}/${snapshotId}`)
})

test('the same admin in a second tab gets no warning', async ({ page, context }) => {
  await openInEditMode(page)
  const second = await context.newPage()
  await openInEditMode(second)
  await expect(second.getByTestId('other-editors-warning')).toBeHidden()
})

test('another admin on the same version sees a warning until the first one exits', async ({
  page,
  browser,
  e2eUserId,
}) => {
  await openInEditMode(page)

  const otherContext = await browser.newContext({
    extraHTTPHeaders: { 'x-e2e-user': `${e2eUserId}999`, 'x-e2e-role': 'admin' },
  })
  const other = await otherContext.newPage()
  await openInEditMode(other)
  await expect(other.getByTestId('other-editors-warning')).toHaveText('Toinen ylläpitäjä muokkaa myös tätä versiota.')

  const released = page.waitForResponse(
    response => response.url().endsWith('/editors') && response.request().method() === 'DELETE'
  )
  await page.getByRole('button', { name: 'Poistu muokkaustilasta' }).click()
  await page.getByTestId('exit-edit-mode-dialog').getByRole('button', { name: 'Poistu muokkaustilasta' }).click()
  await released

  await other.reload()
  await expect(other.getByTestId('filter-edit-mode-overlay')).toBeVisible()
  await expect(other.getByTestId('other-editors-warning')).toBeHidden()
  await otherContext.close()
})

test('the admin version picker warns when someone else is editing the selected version', async ({
  page,
  browser,
  e2eUserId,
}) => {
  const otherContext = await browser.newContext({
    extraHTTPHeaders: { 'x-e2e-user': `${e2eUserId}999`, 'x-e2e-role': 'admin' },
  })
  const other = await otherContext.newPage()
  await openInEditMode(other)

  await page.goto('/admin')
  await page.getByRole('tab', { name: 'Filtteri asetukset' }).click()
  await page.getByRole('combobox', { name: 'Muokattava versio' }).click()
  await page.getByRole('option', { name: snapshotName, exact: true }).click()
  await expect(page.getByTestId('version-other-editors-warning')).toHaveText(
    'Toinen ylläpitäjä muokkaa tätä versiota parhaillaan.'
  )
  await otherContext.close()
})
