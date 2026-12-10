import type { Page } from '@playwright/test'

import { expect } from './fixtures'

export const applyPending = async (page: Page) => {
  const overlay = page.getByTestId('filter-edit-mode-overlay')
  await overlay.getByRole('button', { name: 'Tallenna muutokset versioon' }).click()
  const dialog = page.getByTestId('pending-review-dialog')
  await expect(dialog).toBeVisible()

  const applied = page.waitForResponse(
    response => response.url().endsWith('/mutate') && response.request().method() === 'POST'
  )
  await dialog.getByRole('button', { name: 'Tallenna versioon', exact: true }).click()
  expect((await applied).status()).toBe(200)

  await expect(dialog).toBeHidden()
  await expect(overlay.getByTestId('pending-count')).toHaveText('Tallentamattomia muutoksia: 0')
}
