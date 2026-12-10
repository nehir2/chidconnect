import { unlinkSync } from 'node:fs'
import { join } from 'node:path'
import request from 'supertest'
import { app } from '../src/app.js'
import { signToken } from '../src/auth.js'
import { db } from '../src/db.js'
import { createUser } from '../src/users.js'

const PASSWORD = 'Secret123!'
const MAX_SIZE = 10 * 1024 * 1024

// Smallest bytes that are recognised as each allowed type.
const PDF = Buffer.from('%PDF-1.4\n% test document\n')
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('rest of the image'),
])
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])

let parent, otherParent, child, specialist, otherSpecialist
let tokens

function reset() {
  db.exec('DELETE FROM documents')
  db.exec('DELETE FROM specialist_links')
  db.exec('DELETE FROM users')
  parent = createUser({ name: 'Parent', email: 'parent@test.local', password: PASSWORD, role: 'parent' })
  otherParent = createUser({ name: 'Other Parent', email: 'other@test.local', password: PASSWORD, role: 'parent' })
  child = createUser({ name: 'Child', email: 'child@test.local', password: PASSWORD, role: 'child', parentId: parent.id })
  specialist = createUser({ name: 'Spec', email: 'spec@test.local', password: PASSWORD, role: 'specialist' })
  otherSpecialist = createUser({ name: 'Spec 2', email: 'spec2@test.local', password: PASSWORD, role: 'specialist' })
  tokens = Object.fromEntries(
    Object.entries({ parent, otherParent, child, specialist, otherSpecialist }).map(([k, u]) => [k, signToken(u)]),
  )
}

const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` })

function link(specialistUser = specialist) {
  db.prepare(
    'INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, ?)',
  ).run(child.id, specialistUser.id, 'psychologist')
}

// The request body is the file itself; X-File-Name carries its (encoded) name.
function upload(body = PDF, { who = 'parent', name = 'report.pdf', type = 'application/pdf' } = {}) {
  return request(app)
    .post(`/api/children/${child.id}/documents`)
    .set(auth(who))
    .set('Content-Type', type)
    .set('X-File-Name', encodeURIComponent(name))
    .send(body)
}

function listDocuments(who = 'parent') {
  return request(app).get(`/api/children/${child.id}/documents`).set(auth(who))
}

// Collects a binary response into a Buffer.
function binary(res, callback) {
  const chunks = []
  res.on('data', (chunk) => chunks.push(chunk))
  res.on('end', () => callback(null, Buffer.concat(chunks)))
}

function download(id, who = 'parent') {
  return request(app).get(`/api/documents/${id}/download`).set(auth(who)).buffer(true).parse(binary)
}

beforeEach(reset)

describe('uploading a document (FR-M6-01)', () => {
  test('a parent uploads a PDF', async () => {
    const res = await upload()
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      child_id: child.id,
      uploaded_by: parent.id,
      uploader_name: 'Parent',
      name: 'report.pdf',
      file_type: 'pdf',
    })
    expect(res.body.stored_name).toBeUndefined()
  })

  test('a linked specialist uploads a PNG and a JPEG', async () => {
    link()
    const png = await upload(PNG, { who: 'specialist', name: 'photo.png', type: 'image/png' })
    const jpeg = await upload(JPEG, { who: 'specialist', name: 'scan.jpg', type: 'image/jpeg' })
    expect(png.status).toBe(201)
    expect(png.body.file_type).toBe('png')
    expect(jpeg.status).toBe(201)
    expect(jpeg.body.file_type).toBe('jpeg')
  })

  test('the file name is cleaned: no folders, a default when missing', async () => {
    expect((await upload(PDF, { name: '../secret/plan.pdf' })).body.name).toBe('plan.pdf')
    expect((await upload(PDF, { name: '' })).body.name).toBe('document.pdf')
  })

  test('a request without a token returns 401', async () => {
    const res = await request(app).post(`/api/children/${child.id}/documents`).send(PDF)
    expect(res.status).toBe(401)
  })

  test('an unlinked specialist, another parent and the child cannot upload', async () => {
    expect((await upload(PDF, { who: 'specialist' })).status).toBe(403)
    expect((await upload(PDF, { who: 'otherParent' })).status).toBe(403)
    expect((await upload(PDF, { who: 'child' })).status).toBe(403)
  })
})

describe('rejected files (FR-M6-02)', () => {
  test('a file that is not a PDF, JPEG or PNG is rejected', async () => {
    const res = await upload(Buffer.from('just some text'), { name: 'notes.pdf' })
    expect(res.status).toBe(415)
    expect(res.body.error).toMatch(/PDF, JPEG and PNG/)
  })

  test('the type comes from the file, not from the Content-Type header', async () => {
    const fake = await upload(Buffer.from('not an image'), { name: 'fake.png', type: 'image/png' })
    expect(fake.status).toBe(415)
    const real = await upload(PDF, { type: 'text/plain' })
    expect(real.status).toBe(201)
    expect(real.body.file_type).toBe('pdf')
  })

  test('an empty request and a JSON body are rejected', async () => {
    expect((await upload(Buffer.alloc(0))).status).toBe(400)
    const json = await request(app)
      .post(`/api/children/${child.id}/documents`)
      .set(auth('parent'))
      .send({ not: 'a file' })
    expect(json.status).toBe(400)
  })

  test('a file of exactly 10 MB is accepted, one byte more is rejected', async () => {
    const exact = Buffer.concat([PDF, Buffer.alloc(MAX_SIZE - PDF.length)])
    expect((await upload(exact)).status).toBe(201)

    const tooBig = Buffer.concat([PDF, Buffer.alloc(MAX_SIZE - PDF.length + 1)])
    const res = await upload(tooBig)
    expect(res.status).toBe(413)
    expect(res.body.error).toMatch(/10 MB/)
  })
})

describe('listing documents (FR-M6-03, FR-M6-05)', () => {
  test('the parent and a linked specialist see the documents, newest first', async () => {
    link()
    await upload(PDF, { name: 'first.pdf' })
    await upload(PDF, { who: 'specialist', name: 'second.pdf' })

    for (const who of ['parent', 'specialist']) {
      const res = await listDocuments(who)
      expect(res.status).toBe(200)
      expect(res.body.map((d) => d.name)).toEqual(['second.pdf', 'first.pdf'])
      expect(res.body[0].stored_name).toBeUndefined()
    }
  })

  test('the child cannot see the documents', async () => {
    await upload()
    expect((await listDocuments('child')).status).toBe(403)
  })

  test('an unlinked specialist and another parent cannot see the documents', async () => {
    await upload()
    expect((await listDocuments('specialist')).status).toBe(403)
    expect((await listDocuments('otherParent')).status).toBe(403)
  })

  test('a request without a token returns 401', async () => {
    const res = await request(app).get(`/api/children/${child.id}/documents`)
    expect(res.status).toBe(401)
  })
})

describe('downloading a document (FR-M6-04)', () => {
  test('a linked specialist downloads the exact file the parent uploaded', async () => {
    link()
    const created = await upload(PDF, { name: 'çocuk raporu.pdf' })
    const res = await download(created.body.id, 'specialist')

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/pdf/)
    expect(res.headers['content-disposition']).toContain("filename*=UTF-8''%C3%A7ocuk%20raporu.pdf")
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.body.equals(PDF)).toBe(true)
  })

  test('the image type is sent back as its own content type', async () => {
    const created = await upload(PNG, { name: 'photo.png', type: 'image/png' })
    const res = await download(created.body.id)
    expect(res.headers['content-type']).toMatch(/image\/png/)
    expect(res.body.equals(PNG)).toBe(true)
  })

  test('the child, an unlinked specialist and another parent cannot download', async () => {
    const created = await upload()
    expect((await download(created.body.id, 'child')).status).toBe(403)
    expect((await download(created.body.id, 'specialist')).status).toBe(403)
    expect((await download(created.body.id, 'otherParent')).status).toBe(403)
  })

  test('a specialist can no longer download once the link is removed', async () => {
    link()
    const created = await upload()
    expect((await download(created.body.id, 'specialist')).status).toBe(200)
    db.prepare('DELETE FROM specialist_links WHERE specialist_id = ?').run(specialist.id)
    expect((await download(created.body.id, 'specialist')).status).toBe(403)
  })

  test('a request without a token returns 401, an unknown document 404', async () => {
    const created = await upload()
    const noToken = await request(app).get(`/api/documents/${created.body.id}/download`)
    expect(noToken.status).toBe(401)
    expect((await download(999999)).status).toBe(404)
  })

  test('a document whose file has disappeared returns 404', async () => {
    const created = await upload()
    const row = db.prepare('SELECT stored_name FROM documents WHERE id = ?').get(created.body.id)
    unlinkSync(join(process.env.UPLOAD_DIR, row.stored_name))
    expect((await download(created.body.id)).status).toBe(404)
  })
})
