import { expect } from '@playwright/test'

// Demo users created by backend/src/seed.js; all share this password.
export const PASSWORD = 'Password123!'

export const USERS = {
  parent: 'parent@childconnect.test',
  child: 'child@childconnect.test',
  specialist: 'specialist@childconnect.test', // linked to the child in the seed data
  teacher: 'teacher@childconnect.test', // a specialist who is not linked yet
}

export async function login(page, email, password = PASSWORD) {
  await page.goto('/')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

export async function logout(page) {
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
}
