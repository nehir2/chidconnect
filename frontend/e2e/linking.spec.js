import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M2 – Linking specialists

test('M2 / Flow 2: a parent links a specialist, the specialist sees the child, and loses access after unlinking', async ({
  page,
}) => {
  // 1. The parent links the not-yet-linked teacher (FR-M2-01, FR-M2-02, FR-M2-03).
  await login(page, USERS.parent)
  const panel = page.getByTestId('linked-specialists')
  await panel.getByLabel('Specialist email').fill(USERS.teacher)
  await panel.getByLabel('Type').selectOption('teacher')
  await panel.getByRole('button', { name: 'Link specialist' }).click()
  await expect(panel.getByRole('listitem').filter({ hasText: USERS.teacher })).toBeVisible()
  await logout(page)

  // 2. The teacher now sees the child (FR-M2-05).
  await login(page, USERS.teacher)
  await expect(page.getByTestId('my-children')).toContainText('Can Demo')
  await logout(page)

  // 3. The parent unlinks the teacher, after a confirmation step (FR-M2-04).
  await login(page, USERS.parent)
  const row = page.getByTestId('linked-specialists').getByRole('listitem').filter({ hasText: USERS.teacher })
  await row.getByRole('button', { name: 'Unlink' }).click()
  await row.getByRole('button', { name: 'Yes, unlink' }).click()
  await expect(row).toHaveCount(0)
  await logout(page)

  // 4. The teacher no longer sees the child (FR-M2-06).
  await login(page, USERS.teacher)
  await expect(page.getByTestId('specialist-home')).toContainText('You are not linked to any child yet')
  await expect(page.getByTestId('my-children')).toHaveCount(0)
})

test('M2: linking an email that is not a registered specialist shows an error', async ({ page }) => {
  await login(page, USERS.parent)
  const panel = page.getByTestId('linked-specialists')
  await panel.getByLabel('Specialist email').fill('nobody@childconnect.test')
  await panel.getByRole('button', { name: 'Link specialist' }).click()

  await expect(panel.getByRole('alert')).toHaveText('No registered specialist with this email')
})
