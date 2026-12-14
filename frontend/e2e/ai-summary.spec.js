import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M8 – AI weekly summary. Playwright starts the backend with AI_MODE=mock
// (playwright.config.js), so no API key is needed and no real model is called.

// Today as 'YYYY-MM-DD' in the browser's time zone, the format of <input type="date">.
function today() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

async function getSummary(page) {
  const card = page.getByTestId('ai-summary')
  await card.getByRole('button', { name: 'Get AI summary' }).click()
  return card
}

test('M8: the parent gets an "AI-generated" summary that links to its source records', async ({ page }) => {
  await login(page, USERS.parent)
  const card = await getSummary(page)

  // FR-M8-04: clearly labelled, and presented as a suggestion only (FR-M8-05).
  await expect(card.getByTestId('ai-label')).toHaveText('AI-generated')
  await expect(card.getByTestId('ai-text')).toContainText('summary for the parent')
  await expect(card).toContainText('not a diagnosis or treatment advice')

  // FR-M8-03: the seed data has events and tasks in the current week, and each one is linked.
  const sources = card.getByTestId('ai-sources')
  await expect(sources.getByRole('link', { name: 'Event: Speech therapy' })).toBeVisible()
  const taskLink = sources.getByRole('link', { name: 'Task: Read for 20 minutes' })
  await expect(taskLink).toBeVisible()

  // A source link jumps to the record it came from.
  const target = await taskLink.getAttribute('href')
  await taskLink.click()
  await expect(page).toHaveURL(new RegExp(`${target}$`))
  await expect(page.locator(target)).toContainText('Read for 20 minutes')
})

test("M8: the summary includes this week's specialist observations and links to them", async ({ page }) => {
  // A unique text, so reruns against the same database never match an older observation.
  const text = `Named five colours at circle time ${Date.now()}`

  // M5: the linked specialist writes an observation dated today.
  await login(page, USERS.specialist)
  const form = page.getByTestId('entry-form')
  await form.getByLabel('Entry date').fill(today())
  await form.getByLabel('Observation text').fill(text)
  await form.getByRole('button', { name: 'Add entry' }).click()
  await expect(page.getByTestId('entry-item').filter({ hasText: text })).toBeVisible()
  await logout(page)

  // The parent's summary of this week lists it as a source and links to it (FR-M8-03, FR-M8-04).
  await login(page, USERS.parent)
  const card = await getSummary(page)
  await expect(card.getByTestId('ai-text')).toContainText('specialist observation(s)')
  const link = card.getByTestId('ai-sources').getByRole('link', { name: `Observation: ${text}` })
  await expect(link).toBeVisible()

  const target = await link.getAttribute('href')
  expect(target).toMatch(/^#entry-\d+$/)
  await link.click()
  await expect(page).toHaveURL(new RegExp(`${target}$`))
  await expect(page.locator(target)).toContainText(text)
})

test('M8: a linked specialist gets the specialist version; the child has no summary card', async ({ page }) => {
  await login(page, USERS.specialist)
  const card = await getSummary(page)
  await expect(card.getByTestId('ai-label')).toHaveText('AI-generated')
  // FR-M8-02: a separate prompt for the specialist.
  await expect(card.getByTestId('ai-text')).toContainText('summary for the specialist')
  await logout(page)

  await login(page, USERS.child)
  await expect(page.getByTestId('child-home')).toBeVisible()
  await expect(page.getByTestId('ai-summary')).toHaveCount(0)
})

test('M8: when the summary is unavailable the card shows an error instead', async ({ page }) => {
  // FR-M8-07: simulate a server without a provider by turning the real answer into a 503.
  await page.route('**/api/children/*/ai-summary**', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      status: 503,
      json: { error: 'The AI summary is not set up on this server yet (no AI_API_KEY).' },
    })
  })

  await login(page, USERS.parent)
  const card = await getSummary(page)
  await expect(card.getByRole('alert')).toContainText('not set up')
  await expect(card.getByTestId('ai-label')).toHaveCount(0)

  // The rest of the page keeps working.
  await expect(page.getByTestId('weekly-stats')).toContainText('All tasks')
})
