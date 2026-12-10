import request from 'supertest'
import { app } from '../src/app.js'
import { signToken } from '../src/auth.js'
import { db } from '../src/db.js'
import { createUser } from '../src/users.js'

const PASSWORD = 'Secret123!'
let parent, otherParent, child, specialist, otherSpecialist
let tokens

function reset() {
  db.exec('DELETE FROM specialist_entries')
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

function addEntry(overrides = {}, who = 'specialist') {
  return request(app)
    .post(`/api/children/${child.id}/entries`)
    .set(auth(who))
    .send({ entry_date: '2026-12-01', content: 'Spoke in full sentences today.', ...overrides })
}

function listEntries(who = 'parent') {
  return request(app).get(`/api/children/${child.id}/entries`).set(auth(who))
}

function editEntry(id, overrides = {}, who = 'specialist') {
  return request(app)
    .put(`/api/entries/${id}`)
    .set(auth(who))
    .send({ entry_date: '2026-12-02', content: 'Updated observation.', ...overrides })
}

beforeEach(reset)

describe('adding an entry (FR-M5-01)', () => {
  test('a linked specialist adds an observation', async () => {
    link()
    const res = await addEntry()
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      child_id: child.id,
      created_by: specialist.id,
      author_name: 'Spec',
      entry_date: '2026-12-01',
      content: 'Spoke in full sentences today.',
      edited_at: null,
    })
  })

  test('a request without a token returns 401', async () => {
    const res = await request(app).post(`/api/children/${child.id}/entries`).send({})
    expect(res.status).toBe(401)
  })

  test('an unlinked specialist cannot add an entry', async () => {
    expect((await addEntry({}, 'specialist')).status).toBe(403)
  })

  test('the parent, another parent and the child cannot add an entry', async () => {
    link()
    expect((await addEntry({}, 'parent')).status).toBe(403)
    expect((await addEntry({}, 'otherParent')).status).toBe(403)
    expect((await addEntry({}, 'child')).status).toBe(403)
  })
})

describe('validation of an entry', () => {
  test('the date and the text are required', async () => {
    link()
    expect((await addEntry({ entry_date: '' })).status).toBe(400)
    expect((await addEntry({ content: '   ' })).status).toBe(400)
  })

  test('the date must be a valid date', async () => {
    link()
    const res = await addEntry({ entry_date: 'not-a-date' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/date/i)
  })

  test('the text may be at most 2000 characters', async () => {
    link()
    expect((await addEntry({ content: 'a'.repeat(2000) })).status).toBe(201)
    expect((await addEntry({ content: 'a'.repeat(2001) })).status).toBe(400)
  })
})

describe('listing entries (FR-M5-04, FR-M5-05)', () => {
  test('the parent and a linked specialist see the entries in date order', async () => {
    link()
    await addEntry({ entry_date: '2026-12-03', content: 'Third day' })
    await addEntry({ entry_date: '2026-12-01', content: 'First day' })

    for (const who of ['parent', 'specialist']) {
      const res = await listEntries(who)
      expect(res.status).toBe(200)
      expect(res.body.map((e) => e.content)).toEqual(['First day', 'Third day'])
    }
  })

  test('the child cannot see the entries', async () => {
    link()
    await addEntry()
    expect((await listEntries('child')).status).toBe(403)
  })

  test('an unlinked specialist and another parent cannot see the entries', async () => {
    link()
    await addEntry()
    expect((await listEntries('otherSpecialist')).status).toBe(403)
    expect((await listEntries('otherParent')).status).toBe(403)
  })

  test('a request without a token returns 401', async () => {
    const res = await request(app).get(`/api/children/${child.id}/entries`)
    expect(res.status).toBe(401)
  })
})

describe('editing an entry (FR-M5-02, FR-M5-03)', () => {
  test('the author edits their own entry and it is marked as edited', async () => {
    link()
    const created = await addEntry()
    expect(created.body.edited_at).toBeNull()

    const res = await editEntry(created.body.id)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id: created.body.id,
      entry_date: '2026-12-02',
      content: 'Updated observation.',
    })
    expect(res.body.edited_at).not.toBeNull()

    const list = await listEntries('parent')
    expect(list.body[0].content).toBe('Updated observation.')
    expect(list.body[0].edited_at).not.toBeNull()
  })

  test("another linked specialist cannot edit someone else's entry", async () => {
    link()
    link(otherSpecialist)
    const created = await addEntry()
    expect((await editEntry(created.body.id, {}, 'otherSpecialist')).status).toBe(403)
  })

  test('the parent cannot edit an entry', async () => {
    link()
    const created = await addEntry()
    expect((await editEntry(created.body.id, {}, 'parent')).status).toBe(403)
  })

  test('the author can no longer edit once the link is removed', async () => {
    link()
    const created = await addEntry()
    db.prepare('DELETE FROM specialist_links WHERE specialist_id = ?').run(specialist.id)
    expect((await editEntry(created.body.id)).status).toBe(403)
  })

  test('editing validates the text and an unknown entry returns 404', async () => {
    link()
    const created = await addEntry()
    expect((await editEntry(created.body.id, { content: '' })).status).toBe(400)
    expect((await editEntry(999999)).status).toBe(404)
  })
})
