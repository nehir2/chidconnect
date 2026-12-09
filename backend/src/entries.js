import { db } from './db.js'
import { parseDate } from './events.js'
import { canAccessChild, findChild } from './links.js'

// Errors carry an HTTP status so the router can answer with the right code.
export class EntryError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const MAX_CONTENT_LENGTH = 2000

// The entry with its author's name, so the screen can show who wrote it.
export function getEntry(id) {
  return db
    .prepare(
      `SELECT e.*, u.name AS author_name
       FROM specialist_entries e
       JOIN users u ON u.id = e.created_by
       WHERE e.id = ?`,
    )
    .get(id)
}

function validate({ entry_date, content }) {
  if (!entry_date || !content || !String(content).trim()) {
    throw new EntryError(400, 'Date and observation are required')
  }
  if (!parseDate(entry_date)) {
    throw new EntryError(400, 'Date must be a valid date (YYYY-MM-DD)')
  }
  if (String(content).trim().length > MAX_CONTENT_LENGTH) {
    throw new EntryError(400, `Observation must be at most ${MAX_CONTENT_LENGTH} characters`)
  }
}

// FR-M5-01: a linked specialist adds a dated observation.
export function addEntry(childId, createdBy, body) {
  validate(body)
  const result = db
    .prepare(
      `INSERT INTO specialist_entries (child_id, created_by, entry_date, content)
       VALUES (?, ?, ?, ?)`,
    )
    .run(childId, createdBy, body.entry_date, String(body.content).trim())
  return getEntry(result.lastInsertRowid)
}

// FR-M5-04: the child's entries in date order.
export function listEntries(childId) {
  return db
    .prepare(
      `SELECT e.*, u.name AS author_name
       FROM specialist_entries e
       JOIN users u ON u.id = e.created_by
       WHERE e.child_id = ?
       ORDER BY e.entry_date, e.id`,
    )
    .all(childId)
}

// FR-M5-02, FR-M5-03: only the author edits an entry, and only while still linked.
function loadOwnedEntry(entryId, user) {
  const entry = getEntry(entryId)
  if (!entry) throw new EntryError(404, 'Entry not found')
  if (entry.created_by !== user.id || !canAccessChild(user, findChild(entry.child_id))) {
    throw new EntryError(403, 'Forbidden')
  }
  return entry
}

export function updateEntry(entryId, user, body) {
  loadOwnedEntry(entryId, user)
  validate(body)
  db.prepare(
    `UPDATE specialist_entries
     SET entry_date = ?, content = ?, edited_at = datetime('now')
     WHERE id = ?`,
  ).run(body.entry_date, String(body.content).trim(), entryId)
  return getEntry(entryId)
}
