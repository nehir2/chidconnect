import { expect, test } from '@playwright/test'
import { USERS, login, logout } from './helpers.js'

// M6 – Documents

// A tiny file that starts like a real PDF; the server checks these first bytes.
const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')

const documentRow = (page, name) => page.getByTestId('document-item').filter({ hasText: name })

test('M6: a parent uploads a PDF, downloads it, and a linked specialist sees it', async ({ page }) => {
  // A unique name, so the test also passes on a database that was not reseeded.
  const name = `assessment-${Date.now()}.pdf`

  // FR-M6-01, FR-M6-03: the parent uploads a PDF and sees it in the list.
  await login(page, USERS.parent)
  await expect(page.getByTestId('parent-home')).toBeVisible()
  const form = page.getByTestId('document-form')
  await form.getByLabel('Document file').setInputFiles({ name, mimeType: 'application/pdf', buffer: PDF_BYTES })
  await form.getByRole('button', { name: 'Upload document' }).click()
  const row = documentRow(page, name)
  await expect(row).toBeVisible()
  await expect(row).toContainText('PDF')

  // FR-M6-04: the parent downloads the file under its own name.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    row.getByRole('button', { name: 'Download' }).click(),
  ])
  expect(download.suggestedFilename()).toBe(name)
  await logout(page)

  // FR-M6-04: the linked specialist sees the document too.
  await login(page, USERS.specialist)
  await expect(page.getByTestId('specialist-home')).toBeVisible()
  await expect(documentRow(page, name)).toBeVisible()
})

test('M6: a file of another type is rejected, in the browser and by the server', async ({ page }) => {
  await login(page, USERS.parent)
  const form = page.getByTestId('document-form')

  // FR-M6-02: the browser refuses a text file at once.
  await form.getByLabel('Document file').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('just some notes'),
  })
  await expect(form.getByRole('alert')).toContainText('Only PDF, JPEG and PNG files are allowed')

  // FR-M6-02: a text file that is named and sent as a PDF gets past the browser check,
  // but the server looks at the file itself and answers 415.
  await form.getByLabel('Document file').setInputFiles({
    name: 'fake.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('this is not really a PDF'),
  })
  await form.getByRole('button', { name: 'Upload document' }).click()
  await expect(form.getByRole('alert')).toContainText('Only PDF, JPEG and PNG files are allowed')
  await expect(documentRow(page, 'fake.pdf')).toHaveCount(0)
})

test('M6: the child has no documents section', async ({ page }) => {
  // FR-M6-05: the child cannot see documents.
  await login(page, USERS.child)
  await expect(page.getByTestId('child-home')).toBeVisible()
  await expect(page.getByTestId('document-form')).toHaveCount(0)
  await expect(page.getByTestId('document-list')).toHaveCount(0)
})
