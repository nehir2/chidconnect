import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M1 – Login and roles

test('M1: a wrong password shows a generic error and no home screen', async ({ page }) => {
  await login(page, USERS.parent, 'wrong-password')

  // The same message for a wrong email or a wrong password (FR-M1-03).
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password')
  await expect(page.getByTestId('parent-home')).toHaveCount(0)
})

test('M1: each role lands on its own home screen, the session survives a reload, and logout ends it', async ({
  page,
}) => {
  const homes = [
    [USERS.parent, 'parent-home', 'Parent'],
    [USERS.specialist, 'specialist-home', 'Specialist'],
    [USERS.child, 'child-home', 'Child'],
  ]

  for (const [email, homeId, role] of homes) {
    await login(page, email)
    await expect(page.getByTestId(homeId)).toBeVisible()
    await expect(page.locator('.role-badge')).toHaveText(new RegExp(role, 'i'))

    // The token is kept on the client, so a reload restores the session (FR-M1-05).
    await page.reload()
    await expect(page.getByTestId(homeId)).toBeVisible()

    // Logout returns to the login page; a reload does not bring the session back (FR-M1-05).
    await logout(page)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  }
})
