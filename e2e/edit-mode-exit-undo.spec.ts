import type { APIRequestContext, Page } from '@playwright/test'

import { expect, test } from './fixtures'

const EDITING_VERSION_KEY = 'apparaatti-filter-wording-version'
const SNAPSHOTS_PATH = '/api/admin/filter-config/snapshots'

let snapshotId: number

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

const saveSidebarText = async (page: Page, handleTestId: string, text: string) => {
  await page.getByRole('navigation', { name: /suodat/i }).getByTestId(handleTestId).click()
  const editor = page.getByTestId('wording-edit-dialog')
  await expect(editor).toBeVisible()
  const continueButton = editor.getByRole('button', { name: 'Jatka' })
  if (await continueButton.isVisible()) {
    await continueButton.click()
  }
  await editor.getByRole('textbox', { name: 'Suomeksi' }).fill(text)
  await editor.getByRole('button', { name: 'Tallenna' }).click()
  await expect(editor).toBeHidden()
}

const openExitDialog = async (page: Page) => {
  await page.getByRole('button', { name: 'Poistu muokkaustilasta' }).click()
  const dialog = page.getByTestId('exit-edit-mode-dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

const confirmUndo = async (page: Page, label: string) => {
  const confirm = page.getByTestId('edit-mode-confirm-dialog')
  await confirm.getByRole('button', { name: label, exact: true }).click()
  await expect(confirm).toBeHidden()
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ request, e2eUserId }) => {
  snapshotId = await createSnapshot(request, `e2e-exit-undo-${e2eUserId}`)
})

test.afterAll(async ({ request }) => {
  await request.delete(`${SNAPSHOTS_PATH}/${snapshotId}`)
})

test('one session change is listed in git colours and undone after confirming', async ({ page }) => {
  await openInEditMode(page)
  const questionText = page.getByRole('navigation', { name: /suodat/i }).getByTestId('question-text-lang')
  const original = await questionText.textContent()

  await saveSidebarText(page, 'editable-lang-question', 'Kumottava kysymys e2e')

  const dialog = await openExitDialog(page)
  const row = dialog.getByTestId('filter-diff-row')
  await expect(row).toHaveCount(1)
  await expect(row.getByTestId('diff-added')).toContainText('Kumottava kysymys e2e')

  await row.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirmUndo(page, 'Peruuta muutos')

  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Ei muutoksia tässä muokkausistunnossa.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Jatka muokkaamista' }).click()
  await expect(questionText).toHaveText(original ?? '')
})

test('backing out of the confirmation keeps the change', async ({ page }) => {
  await openInEditMode(page)
  await saveSidebarText(page, 'editable-lang-question', 'Säilyvä kysymys e2e')

  const dialog = await openExitDialog(page)
  const row = dialog.getByTestId('filter-diff-row')
  await row.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirmUndo(page, 'Takaisin')

  await expect(row).toHaveCount(1)
  await row.getByRole('button', { name: 'Peruuta muutos' }).click()
  await confirmUndo(page, 'Peruuta muutos')
  await expect(dialog.getByText('Ei muutoksia tässä muokkausistunnossa.')).toBeVisible()
})

test('undo all reverts every session change at once', async ({ page }) => {
  await openInEditMode(page)
  await saveSidebarText(page, 'editable-lang-question', 'Ensimmäinen e2e')
  await saveSidebarText(page, 'editable-primary-language-option-sv', 'Toinen e2e')

  const dialog = await openExitDialog(page)
  await expect(dialog.getByTestId('filter-diff-row')).toHaveCount(2)

  await dialog.getByRole('button', { name: 'Peruuta kaikki muutokset' }).click()
  await confirmUndo(page, 'Peruuta kaikki muutokset')

  await expect(dialog.getByText('Ei muutoksia tässä muokkausistunnossa.')).toBeVisible()
})
