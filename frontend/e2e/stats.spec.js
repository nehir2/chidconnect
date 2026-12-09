import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M7 – Weekly statistics

// Reads "done/due" from the "All tasks" row of the weekly statistics card.
async function readTotal(page) {
  const row = page.getByTestId('weekly-stats').locator('.rate-row').first()
  await expect(row).toContainText('All tasks')
  const [, done, due] = (await row.textContent()).match(/(\d+)\/(\d+)/)
  return { done: Number(done), due: Number(due) }
}

test('M7: the parent and a linked specialist see the weekly rate; the child does not', async ({ page }) => {
  for (const email of [USERS.parent, USERS.specialist]) {
    await login(page, email)
    const card = page.getByTestId('weekly-stats')
    await expect(card).toBeVisible()
    await expect(card).toContainText('All tasks')
    await expect(card).toContainText(/\d+%/)
    await logout(page)
  }

  // FR-M7-05: the child never sees the statistics.
  await login(page, USERS.child)
  await expect(page.getByTestId('child-home')).toBeVisible()
  await expect(page.getByTestId('weekly-stats')).toHaveCount(0)
})

test('M7: a week without tasks shows "No tasks this week"', async ({ page }) => {
  await login(page, USERS.parent)
  const card = page.getByTestId('weekly-stats')
  const label = card.getByTestId('week-label')
  await expect(label).not.toHaveText('…')
  const thisWeek = await label.textContent()

  // The seed data has no tasks four weeks ahead.
  for (let i = 0; i < 4; i += 1) await card.getByRole('button', { name: 'Next week' }).click()
  await expect(label).not.toHaveText(thisWeek)
  await expect(card).toContainText('No tasks this week')
})

test('M7: when the child completes a task due this week, the rate goes up', async ({ page }) => {
  await login(page, USERS.parent)
  const before = await readTotal(page)
  await logout(page)

  // The child marks one of this week's pending tasks as done.
  await login(page, USERS.child)
  const candidates = page
    .locator('li.task-card')
    .filter({ hasText: /Name ten animals|Play a board game with a friend/ })
    .filter({ has: page.getByRole('button', { name: 'Mark done' }) })
  const title = await candidates.first().locator('h2').textContent()
  const task = page.locator('li.task-card').filter({ hasText: title })
  await task.getByRole('button', { name: 'Mark done' }).click()
  await expect(task.getByRole('button', { name: 'Mark done' })).toHaveCount(0)
  await logout(page)

  await login(page, USERS.parent)
  await expect
    .poll(async () => (await readTotal(page)).done)
    .toBe(before.done + 1)
  expect((await readTotal(page)).due).toBe(before.due)
})

test('M7: assigning a task due this week updates the rate and the assigned list without a reload', async ({
  page,
}) => {
  await login(page, USERS.parent)
  const before = await readTotal(page)

  const title = `Stats refresh check ${Date.now()}`
  const form = page.getByTestId('assign-task-form')
  await form.getByLabel('Title').fill(title)
  await form.getByLabel('Due date').fill(new Date().toISOString().slice(0, 10))
  await form.getByRole('button', { name: 'Assign task' }).click()

  // No page.reload(): the card and the list refresh by themselves.
  await expect.poll(async () => (await readTotal(page)).due).toBe(before.due + 1)
  await expect(page.getByTestId('assigned-tasks')).toContainText(title)
})
