import request from 'supertest'
import { app } from '../src/app.js'
import { signToken } from '../src/auth.js'
import { db } from '../src/db.js'
import { createUser } from '../src/users.js'

// GET /api/children/:id/ai-summary in mock mode (tests/setup.js sets AI_MODE=mock).

const PASSWORD = 'Secret123!'
// Any day of the week 2026-12-07 (Monday) – 2026-12-13 (Sunday).
const WEEK = '2026-12-09'
const SHORT_NOTE = 'Used two-word phrases at play time'
const LONG_NOTE =
  'Talked about the weekend in full sentences, waited for his turn in the group game ' +
  'and asked for help twice when the puzzle got hard.'
const OTHER_CHILD_NOTE = 'Another child: built a tower of ten blocks'
let child, tokens, ids, specialistId

function reset() {
  for (const table of ['events', 'tasks', 'specialist_entries', 'specialist_links', 'users']) {
    db.exec(`DELETE FROM ${table}`)
  }

  const parent = createUser({ name: 'Parent', email: 'parent@test.local', password: PASSWORD, role: 'parent' })
  const otherParent = createUser({ name: 'Other', email: 'other@test.local', password: PASSWORD, role: 'parent' })
  child = createUser({ name: 'Child', email: 'child@test.local', password: PASSWORD, role: 'child', parentId: parent.id })
  const specialist = createUser({ name: 'Spec', email: 'spec@test.local', password: PASSWORD, role: 'specialist' })
  specialistId = specialist.id
  const unlinked = createUser({ name: 'Spec 2', email: 'spec2@test.local', password: PASSWORD, role: 'specialist' })
  const otherChild = createUser({
    name: 'Other child',
    email: 'otherchild@test.local',
    password: PASSWORD,
    role: 'child',
    parentId: otherParent.id,
  })
  db.prepare('INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, ?)').run(
    child.id,
    specialist.id,
    'teacher',
  )
  tokens = Object.fromEntries(
    Object.entries({ parent, otherParent, child, specialist, unlinked }).map(([k, u]) => [k, signToken(u)]),
  )

  const event = db.prepare(
    `INSERT INTO events (child_id, created_by, title, event_date, start_time, end_time)
     VALUES (?, ?, ?, ?, '10:00', '11:00')`,
  )
  const task = db.prepare(
    `INSERT INTO tasks (child_id, assigned_by, title, development_area, due_date, status)
     VALUES (?, ?, ?, 'Language', ?, ?)`,
  )
  const entry = db.prepare(
    'INSERT INTO specialist_entries (child_id, created_by, entry_date, content) VALUES (?, ?, ?, ?)',
  )
  ids = {
    eventInWeek: Number(event.run(child.id, parent.id, 'Speech therapy', '2026-12-08').lastInsertRowid),
    eventNextWeek: Number(event.run(child.id, parent.id, 'Swimming', '2026-12-15').lastInsertRowid),
    taskInWeek: Number(task.run(child.id, specialist.id, 'Read for 20 minutes', '2026-12-10', 'done').lastInsertRowid),
    taskNextWeek: Number(task.run(child.id, specialist.id, 'Name ten animals', '2026-12-16', 'pending').lastInsertRowid),
    entryInWeek: Number(entry.run(child.id, specialist.id, '2026-12-09', SHORT_NOTE).lastInsertRowid),
    entryNextWeek: Number(entry.run(child.id, specialist.id, '2026-12-17', 'Counted to ten alone').lastInsertRowid),
    // Same week, but another child: must never reach this child's summary (FR-M8-03).
    entryOtherChild: Number(entry.run(otherChild.id, specialist.id, '2026-12-09', OTHER_CHILD_NOTE).lastInsertRowid),
  }
}

const addNote = (date, content) =>
  Number(
    db
      .prepare('INSERT INTO specialist_entries (child_id, created_by, entry_date, content) VALUES (?, ?, ?, ?)')
      .run(child.id, specialistId, date, content).lastInsertRowid,
  )
const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` })
const getSummary = (who, week = WEEK) =>
  request(app).get(`/api/children/${child.id}/ai-summary?week=${week}`).set(auth(who))

const savedMode = process.env.AI_MODE
beforeEach(reset)
afterEach(() => {
  process.env.AI_MODE = savedMode
  delete process.env.AI_API_KEY
})

describe('the summary (FR-M8-01, FR-M8-03, FR-M8-04)', () => {
  test('the parent gets an "AI-generated" summary of the week with its source records', async () => {
    const res = await getSummary('parent')

    expect(res.status).toBe(200)
    expect(res.body.label).toBe('AI-generated')
    expect(res.body.week).toEqual({ start: '2026-12-07', end: '2026-12-13' })
    expect(res.body.text).toContain('Mock summary for the parent')
    expect(res.body.text).toContain('1 event(s), 1 task(s) and 1 specialist observation(s)')
    // Events (M3), tasks (M4) and specialist observations (M5), in date order.
    expect(res.body.sources).toEqual([
      { type: 'event', id: ids.eventInWeek, date: '2026-12-08', title: 'Speech therapy' },
      { type: 'entry', id: ids.entryInWeek, date: '2026-12-09', title: SHORT_NOTE },
      { type: 'task', id: ids.taskInWeek, date: '2026-12-10', title: 'Read for 20 minutes' },
    ])
  })

  test("records of other weeks are not sent: next week's summary has only next week's records", async () => {
    const res = await getSummary('parent', '2026-12-15')
    expect(res.body.sources.map((s) => `${s.type}#${s.id}`).sort()).toEqual(
      [`event#${ids.eventNextWeek}`, `task#${ids.taskNextWeek}`, `entry#${ids.entryNextWeek}`].sort(),
    )
  })

  test("another child's observations are never part of the summary (FR-M8-03)", async () => {
    const res = await getSummary('parent')
    expect(res.body.sources).not.toContainEqual(expect.objectContaining({ type: 'entry', id: ids.entryOtherChild }))
  })

  test('a long observation is shortened in its source link', async () => {
    const id = addNote('2026-12-11', LONG_NOTE)
    const res = await getSummary('specialist')
    const source = res.body.sources.find((s) => s.type === 'entry' && s.id === id)

    expect(source.title.length).toBeLessThanOrEqual(60)
    expect(source.title).toMatch(/^Talked about the weekend in full sentences.*…$/)
  })

  test('a linked specialist gets the summary written for a specialist (FR-M8-02)', async () => {
    const res = await getSummary('specialist')
    expect(res.status).toBe(200)
    expect(res.body.text).toContain('Mock summary for the specialist')
  })

  test('a week with no records says so', async () => {
    const res = await getSummary('parent', '2027-03-01')
    expect(res.status).toBe(200)
    expect(res.body.sources).toEqual([])
    expect(res.body.text).toContain('nothing to summarize')
  })
})

// A fake provider (no network, no key) shows exactly what would be sent to the model.
describe('what the model receives (FR-M8-03)', () => {
  test("the week's observations go to the model in full with their author; nothing else does", async () => {
    addNote('2026-12-11', LONG_NOTE)
    process.env.AI_MODE = 'gemini'
    process.env.AI_API_KEY = 'test-key'
    const realFetch = globalThis.fetch
    let prompt
    globalThis.fetch = async (url, init) => {
      prompt = JSON.parse(init.body).contents[0].parts[0].text
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'A good week.' }] } }] }) }
    }
    try {
      const res = await getSummary('parent')
      expect(res.status).toBe(200)
    } finally {
      globalThis.fetch = realFetch
    }

    expect(prompt).toContain(`[entry#${ids.entryInWeek}] 2026-12-09: ${SHORT_NOTE} — observation by Spec`)
    expect(prompt).toContain(LONG_NOTE) // the whole text, not only the shortened title
    expect(prompt).toContain('Speech therapy')
    expect(prompt).toContain('Read for 20 minutes')
    expect(prompt).not.toContain(OTHER_CHILD_NOTE) // another child
    expect(prompt).not.toContain('Counted to ten alone') // another week
  })
})

describe('access (FR-M8-01, FR-M2-06)', () => {
  test('the child, an unlinked specialist and another parent get 403', async () => {
    expect((await getSummary('child')).status).toBe(403)
    expect((await getSummary('unlinked')).status).toBe(403)
    expect((await getSummary('otherParent')).status).toBe(403)
  })

  test('a request without a token gets 401', async () => {
    const res = await request(app).get(`/api/children/${child.id}/ai-summary`)
    expect(res.status).toBe(401)
  })

  test('an invalid week gets 400', async () => {
    expect((await getSummary('parent', '2026-13-40')).status).toBe(400)
  })
})

describe('without a working provider (FR-M8-07)', () => {
  test('no AI_API_KEY: 503 with a message, and the rest of the API keeps working', async () => {
    process.env.AI_MODE = 'gemini'

    const res = await getSummary('parent')
    expect(res.status).toBe(503)
    expect(res.body.error).toMatch(/not set up/)

    const tasks = await request(app).get(`/api/children/${child.id}/tasks`).set(auth('parent'))
    expect(tasks.status).toBe(200)
  })

  test('the provider fails: 502 with a message', async () => {
    process.env.AI_MODE = 'gemini'
    process.env.AI_API_KEY = 'test-key'
    const realFetch = globalThis.fetch
    const realConsoleError = console.error
    globalThis.fetch = async () => {
      throw new Error('ECONNRESET')
    }
    console.error = () => {}
    try {
      const res = await getSummary('parent')
      expect(res.status).toBe(502)
      expect(res.body.error).toMatch(/not available right now/)
    } finally {
      globalThis.fetch = realFetch
      console.error = realConsoleError
    }
  })
})
