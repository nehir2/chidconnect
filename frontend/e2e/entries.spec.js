import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

test('M5: a specialist adds an observation, the parent reads it, the child never sees it', async ({ page }) => {
  // A unique text, so reruns against the same database never match an older entry.
  const text = `Used two-word phrases at play time ${Date.now()}`

  // The linked specialist adds an observation and can edit it (FR-M5-01, FR-M5-02).
  await login(page, USERS.specialist)
  await expect(page.getByTestId('specialist-home')).toBeVisible()

  const form = page.getByTestId('entry-form')
  await form.getByLabel('Entry date').fill('2026-12-03')
  await form.getByLabel('Observation text').fill(text)
  await form.getByRole('button', { name: 'Add entry' }).click()

  const entry = page.getByTestId('entry-item').filter({ hasText: text })
  await expect(entry).toBeVisible()
  await expect(entry.getByRole('button', { name: 'Edit' })).toBeVisible()
  await logout(page)

  // The parent reads it, read-only: no form and no Edit button (FR-M5-04).
  await login(page, USERS.parent)
  await expect(page.getByTestId('parent-home')).toBeVisible()
  const parentEntry = page.getByTestId('entry-item').filter({ hasText: text })
  await expect(parentEntry).toBeVisible()
  await expect(page.getByTestId('entry-form')).toHaveCount(0)
  await expect(parentEntry.getByRole('button', { name: 'Edit' })).toHaveCount(0)
  await logout(page)

  // The child never sees the observations (FR-M5-05).
  await login(page, USERS.child)
  await expect(page.getByTestId('child-home')).toBeVisible()
  await expect(page.getByTestId('entry-list')).toHaveCount(0)
  await expect(page.getByText(text)).toHaveCount(0)
})
