import type { APIRequestContext, Page } from '@playwright/test'

import { applyPending } from './editModePending'
import { expect, test } from './fixtures'

const EDITING_VERSION_KEY = 'apparaatti-filter-wording-version'
const PENDING_KEY = 'apparaatti-filter-pending-edits'
const SNAPSHOTS_PATH = '/api/admin/filter-config/snapshots'
const MUTATE_ROUTE = '**/api/admin/filter-config/snapshots/*/mutate'
const EMPTY = 'Ei tallentamattomia muutoksia.'

let snapshotId: number
let snapshotName: string

const createSnapshot = async (request: APIRequestContext, name: string): Promise<number> => {
  const response = await request.post(SNAPSHOTS_PATH, {
    data: { name, description: 'e2e', base: { kind: 'published' }, mutations: { wordings: [] } },
  })
  expect(response.status()).toBe(201)
  return (await response.json()).id
}

const storedFilter = async (request: APIRequestContext, filterId: string) => {
  const payload = await (await request.get(`${SNAPSHOTS_PATH}/${snapshotId}`)).json()
  const config = payload.filters.find((filter: { id: string }) => filter.id === filterId)
  return config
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

const acceptLeavePrompts = (page: Page) => {
  page.on('dialog', dialog => void dialog.accept())
}

const panel = (page: Page) => page.getByTestId('filter-edit-mode-overlay')

const expectPendingCount = async (page: Page, count: number) => {
  await expect(panel(page).getByTestId('pending-count')).toHaveText(`Tallentamattomia muutoksia: ${count}`)
}

const stageSidebarText = async (page: Page, handleTestId: string, text: string) => {
  await page
    .getByRole('navigation', { name: /suodat/i })
    .getByTestId(handleTestId)
    .click()
  const editor = page.getByTestId('wording-edit-dialog')
  await expect(editor).toBeVisible()
  const continueButton = editor.getByRole('button', { name: 'Jatka' })
  if (await continueButton.isVisible()) {
    await editor.getByRole('combobox', { name: /Muokattava variantti/ }).click()
    await page.getByRole('option', { name: /^Yleinen oletusteksti/ }).click()
    await continueButton.click()
  }
  await editor.getByRole('textbox', { name: 'Suomeksi' }).fill(text)
  await editor.getByRole('button', { name: 'Lisää muutoksiin' }).click()
  await expect(editor).toBeHidden()
}

const stagePending = async (page: Page, batches: unknown[]) => {
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [
    PENDING_KEY,
    JSON.stringify({ versionId: snapshotId, batches }),
  ] as const)
  await page.reload()
  await expect(panel(page)).toBeVisible()
}

const openExitDialog = async (page: Page) => {
  await panel(page).getByRole('button', { name: 'Poistu muokkaustilasta' }).click()
  const dialog = page.getByTestId('exit-edit-mode-dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

const openReview = async (page: Page) => {
  await panel(page).getByRole('button', { name: 'Tallenna muutokset versioon' }).click()
  const dialog = page.getByTestId('pending-review-dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

const confirm = async (page: Page, label: string) => {
  const dialog = page.getByTestId('edit-mode-confirm-dialog')
  await dialog.getByRole('button', { name: label, exact: true }).click()
  await expect(dialog).toBeHidden()
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ request, e2eUserId }) => {
  snapshotName = `e2e-staging-${e2eUserId}`
  snapshotId = await createSnapshot(request, snapshotName)
})

test.afterAll(async ({ request }) => {
  await request.delete(`${SNAPSHOTS_PATH}/${snapshotId}`)
})

test('an edit shows on the page but reaches the version only when saved', async ({ page, request }) => {
  await openInEditMode(page)
  const questionText = page.getByRole('navigation', { name: /suodat/i }).getByTestId('question-text-lang')

  await stageSidebarText(page, 'editable-lang-question', 'Odottava kysymys e2e')

  await expect(questionText).toHaveText('Odottava kysymys e2e')
  await expectPendingCount(page, 1)
  expect(JSON.stringify(await storedFilter(request, 'lang'))).not.toContain('Odottava kysymys e2e')

  const dialog = await openExitDialog(page)
  await expect(dialog.getByTestId('filter-diff-row').getByTestId('diff-added')).toContainText('Odottava kysymys e2e')
  await dialog.getByRole('button', { name: 'Tallenna versioon ja poistu' }).click()

  await expect(panel(page)).toBeHidden()
  expect(JSON.stringify(await storedFilter(request, 'lang'))).toContain('Odottava kysymys e2e')
})

test('pending edits survive a reload and are shared with another tab', async ({ page, context }) => {
  await openInEditMode(page)
  acceptLeavePrompts(page)
  await stageSidebarText(page, 'editable-lang-question', 'Uudelleenlatauksen kestävä e2e')

  await page.reload()
  await expectPendingCount(page, 1)

  const second = await context.newPage()
  await openInEditMode(second)
  await expectPendingCount(second, 1)
  await stageSidebarText(second, 'editable-primary-language-option-sv', 'Toisen välilehden e2e')
  await expectPendingCount(page, 2)
})

test('dropping a text change asks first, and backing out keeps it', async ({ page }) => {
  await openInEditMode(page)
  const questionText = page.getByRole('navigation', { name: /suodat/i }).getByTestId('question-text-lang')
  const original = await questionText.textContent()
  await stageSidebarText(page, 'editable-lang-question', 'Peruttava kysymys e2e')

  const dialog = await openExitDialog(page)
  const row = dialog.getByTestId('filter-diff-row')
  await row.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Takaisin')
  await expect(row).toHaveCount(1)

  await row.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Peruuta muutos')
  await expect(dialog.getByText(EMPTY)).toBeVisible()

  await dialog.getByRole('button', { name: 'Jatka muokkaamista' }).click()
  await expect(dialog).toBeHidden()
  await expect(questionText).toHaveText(original ?? '')
  await expectPendingCount(page, 0)
})

test('a flag toggled in the overview is listed as one row and can be dropped', async ({ page, request }) => {
  await openInEditMode(page)
  const before = (await storedFilter(request, 'primary-language')).showInWelcomeModal

  await page.getByRole('button', { name: 'Avaa suodattimien yleisnäkymä' }).click()
  const overview = page.getByRole('dialog')
  const welcome = overview
    .getByTestId('filter-order-row-primary-language')
    .getByRole('checkbox', { name: 'Aloitusikkuna' })
  await welcome.click()
  await expect(welcome).toBeChecked({ checked: !before })
  await overview.getByRole('button', { name: 'Sulje' }).click()

  const dialog = await openExitDialog(page)
  await expect(dialog.getByTestId('filter-diff-row')).toHaveCount(1)
  await dialog.getByTestId('filter-diff-row').getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Peruuta muutos')

  await expect(dialog.getByText(EMPTY)).toBeVisible()
  expect((await storedFilter(request, 'primary-language')).showInWelcomeModal).toBe(before)
})

test('a reorder is one order row, and dropping it restores the order', async ({ page }) => {
  await openInEditMode(page)

  await page.getByRole('button', { name: 'Avaa suodattimien yleisnäkymä' }).click()
  const overview = page.getByRole('dialog')
  await overview.getByRole('button', { name: 'Siirrä suodatinta lang alaspäin' }).click()
  await overview.getByRole('button', { name: 'Sulje' }).click()

  const dialog = await openExitDialog(page)
  await expect(dialog.getByTestId('pending-order-row')).toBeVisible()
  await expect(dialog.getByTestId('filter-diff-row')).toHaveCount(0)

  await dialog.getByTestId('pending-order-row').getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Peruuta muutos')
  await expect(dialog.getByText(EMPTY)).toBeVisible()
})

test('a rename and an added option are listed and can each be dropped', async ({ page, request }) => {
  await openInEditMode(page)
  acceptLeavePrompts(page)
  const variantName = (await storedFilter(request, 'lang')).variants[0].name
  await stagePending(page, [
    { wordings: [], settings: [{ op: 'renameVariant', filterId: 'lang', variantName, newName: 'e2e-renamed' }] },
    {
      wordings: [
        { op: 'variantQuestion', filterId: 'lang', variantName: 'e2e-renamed', text: { fi: 'Q', sv: 'Q', en: 'Q' } },
      ],
      settings: [
        {
          op: 'addOption',
          filterId: 'lang',
          variantName: 'e2e-renamed',
          optionId: 'e2e-added',
          name: { fi: 'Lisätty', sv: 'Tillagd', en: 'Added' },
        },
      ],
    },
  ])

  const dialog = await openReview(page)
  const renameRow = dialog.getByTestId('pending-rename-row')
  const optionRow = dialog.getByTestId('filter-structure-diff-row')
  await expect(renameRow).toContainText(`${variantName} → e2e-renamed`)
  await expect(optionRow).toContainText('e2e-added')

  await optionRow.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Peruuta muutos')
  await expect(optionRow).toHaveCount(0)

  await renameRow.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirm(page, 'Peruuta muutos')
  await expect(renameRow).toHaveCount(0)
  await expect(dialog.getByTestId('filter-diff-row')).toHaveCount(1)
  await expect(dialog.getByTestId('filter-diff-row').getByText(variantName, { exact: true })).toBeVisible()

  await dialog.getByRole('button', { name: 'Hylkää kaikki' }).click()
  await confirm(page, 'Hylkää kaikki')
  await expect(dialog.getByText(EMPTY)).toBeVisible()
  expect(JSON.stringify(await storedFilter(request, 'lang'))).not.toContain('e2e-renamed')
})

test('discarding on exit leaves edit mode without touching the version', async ({ page, request }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Hylättävä kysymys e2e')

  const dialog = await openExitDialog(page)
  await dialog.getByRole('button', { name: 'Hylkää ja poistu' }).click()
  await confirm(page, 'Hylkää kaikki')

  await expect(panel(page)).toBeHidden()
  expect(await page.evaluate(key => window.localStorage.getItem(key), PENDING_KEY)).toBeNull()
  expect(JSON.stringify(await storedFilter(request, 'lang'))).not.toContain('Hylättävä kysymys e2e')
})

test('a failed save keeps the changes and says so until the dialog is closed', async ({ page }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Epäonnistuva tallennus e2e')

  await page.route(MUTATE_ROUTE, route => route.fulfill({ status: 500, body: '{}' }))
  const dialog = await openReview(page)
  await dialog.getByRole('button', { name: 'Tallenna versioon', exact: true }).click()
  await expect(dialog.getByText('Tallennus epäonnistui. Muutokset ovat yhä tallentamatta.')).toBeVisible()
  await expect(dialog.getByTestId('filter-diff-row')).toHaveCount(1)

  await dialog.getByRole('button', { name: 'Jatka muokkaamista' }).click()
  await expect(dialog).toBeHidden()
  await page.unroute(MUTATE_ROUTE)
  const reopened = await openReview(page)
  await expect(reopened.getByText('Tallennus epäonnistui. Muutokset ovat yhä tallentamatta.')).toBeHidden()
  await reopened.getByRole('button', { name: 'Jatka muokkaamista' }).click()
  await expect(reopened).toBeHidden()

  await applyPending(page)
})

test('closing the tab with pending changes asks the browser first', async ({ page }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Suljettava välilehti e2e')

  const prompt = page.waitForEvent('dialog')
  await page.close({ runBeforeUnload: true })
  const dialog = await prompt
  expect(dialog.type()).toBe('beforeunload')
  await dialog.dismiss()
  expect(page.isClosed()).toBe(false)
})

test('back to admin asks before discarding the pending changes', async ({ page }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Adminiin palaava e2e')

  await panel(page).getByRole('button', { name: 'Takaisin adminiin' }).click()
  await confirm(page, 'Takaisin')
  await expectPendingCount(page, 1)

  await panel(page).getByRole('button', { name: 'Takaisin adminiin' }).click()
  await confirm(page, 'Hylkää ja poistu')
  await expect(page).toHaveURL(/\/admin$/)
  expect(await page.evaluate(key => window.localStorage.getItem(key), PENDING_KEY)).toBeNull()
})

test('the version picker warns about pending changes, resumes them and asks before switching', async ({
  page,
  request,
  e2eUserId,
}) => {
  const otherName = `e2e-staging-other-${e2eUserId}`
  const otherId = await createSnapshot(request, otherName)
  await openInEditMode(page)
  acceptLeavePrompts(page)
  await stageSidebarText(page, 'editable-lang-question', 'Jatkettava kysymys e2e')

  const openPicker = async (name: string) => {
    await page.goto('/admin')
    await page.getByRole('tab', { name: 'Filtteri asetukset' }).click()
    await expect(page.getByTestId('version-pending-edits-warning')).toContainText(snapshotName)
    await page.getByRole('combobox', { name: 'Muokattava versio' }).click()
    await page.getByRole('option', { name, exact: true }).click()
  }

  await openPicker(snapshotName)
  await page.getByRole('button', { name: 'Siirry muokkaustilaan' }).click()
  await expectPendingCount(page, 1)

  await openPicker(otherName)
  await page.getByRole('button', { name: 'Siirry muokkaustilaan' }).click()
  await confirm(page, 'Takaisin')
  await page.getByRole('button', { name: 'Siirry muokkaustilaan' }).click()
  await confirm(page, 'Hylkää ja siirry')
  await expectPendingCount(page, 0)

  await request.delete(`${SNAPSHOTS_PATH}/${otherId}`)
})

test('two admins save in turn and both changes land in the version', async ({ page, browser, request, e2eUserId }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Ensimmäisen ylläpitäjän e2e')

  const otherContext = await browser.newContext({
    extraHTTPHeaders: { 'x-e2e-user': `${e2eUserId}999`, 'x-e2e-role': 'admin' },
  })
  const other = await otherContext.newPage()
  await openInEditMode(other)
  await stageSidebarText(other, 'editable-primary-language-option-sv', 'Toisen ylläpitäjän e2e')
  await applyPending(other)
  await otherContext.close()

  await applyPending(page)
  const stored = JSON.stringify([await storedFilter(request, 'lang'), await storedFilter(request, 'primary-language')])
  expect(stored).toContain('Ensimmäisen ylläpitäjän e2e')
  expect(stored).toContain('Toisen ylläpitäjän e2e')
})

test('the exit dialog can be closed and opened again straight away', async ({ page }) => {
  await openInEditMode(page)
  await stageSidebarText(page, 'editable-lang-question', 'Uudelleen avattava e2e')

  const dialog = await openExitDialog(page)
  await dialog.getByRole('button', { name: 'Jatka muokkaamista' }).click()
  const reopened = await openExitDialog(page)

  await expect(reopened.getByTestId('filter-diff-row')).toHaveCount(1)
  await expect(panel(page)).toBeAttached()
  await expectPendingCount(page, 1)
})
