import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M4 – Tasks

// Today as 'YYYY-MM-DD' in the browser's time zone, the format of <input type="date">.
function today() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const taskCard = (page, title) => page.locator('li.task-card').filter({ hasText: title })

test('M4 Flow 1: a specialist assigns a task, the child completes it, the specialist sees "done"', async ({ page }) => {
  // A unique title, so the test also passes on a database that was not reseeded.
  const title = `Stack five blocks ${Date.now()}`

  // FR-M4-01, FR-M4-02: the linked specialist assigns a task to the child.
  await login(page, USERS.specialist)
  await expect(page.getByTestId('specialist-home')).toBeVisible()
  const form = page.getByTestId('assign-task-form')
  await form.getByLabel('Title', { exact: true }).fill(title)
  await form.getByLabel('Description').fill('Build a tower and count the blocks.')
  await form.getByLabel('Development area').selectOption('Motor')
  await form.getByLabel('Due date').fill(today())
  await form.getByRole('button', { name: 'Assign task' }).click()
  await expect(taskCard(page, title).locator('.status')).toHaveText(/pending/i)
  await logout(page)

  // FR-M4-04, FR-M4-05: the child sees the task and marks it done.
  await login(page, USERS.child)
  const card = taskCard(page, title)
  await expect(card).toContainText('Motor')
  await card.getByRole('button', { name: 'Mark done' }).click()
  await expect(card.locator('.status')).toHaveText(/done/i)
  await expect(card.getByRole('button', { name: 'Mark done' })).toHaveCount(0)
  await logout(page)

  // FR-M4-06: the specialist's status list shows the task as done.
  await login(page, USERS.specialist)
  const row = page.getByTestId('assigned-tasks').locator('li').filter({ hasText: title })
  await expect(row.locator('.status')).toHaveText(/done/i)
})

test('M4: the parent sees every task of the child, also the ones a specialist assigned', async ({ page }) => {
  await login(page, USERS.parent)
  await expect(page.getByTestId('parent-home')).toBeVisible()

  // FR-M4-07: the seed tasks were assigned by the specialist, not by the parent.
  await expect(taskCard(page, 'Practice counting to 20')).toBeVisible()
  await expect(taskCard(page, 'Read for 20 minutes')).toBeVisible()
  await expect(page.getByTestId('assign-task-form')).toBeVisible()
})

test('M4: the child sees their tasks but cannot assign one', async ({ page }) => {
  await login(page, USERS.child)
  await expect(page.getByTestId('child-home')).toBeVisible()
  await expect(taskCard(page, 'Practice counting to 20')).toBeVisible()
  await expect(page.getByTestId('assign-task-form')).toHaveCount(0)
})
