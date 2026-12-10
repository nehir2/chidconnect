import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db } from './db.js'
import { canAccessChild, findChild } from './links.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

// UPLOAD_DIR lets tests write to a temporary folder instead of backend/uploads/.
function uploadDir() {
  return process.env.UPLOAD_DIR || join(__dirname, '..', 'uploads')
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB (FR-M6-02)

const FILE_TYPES = {
  pdf: { mime: 'application/pdf', ext: 'pdf' },
  jpeg: { mime: 'image/jpeg', ext: 'jpg' },
  png: { mime: 'image/png', ext: 'png' },
}

// Errors carry an HTTP status so the router can answer with the right code.
export class DocumentError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// The type comes from the first bytes of the file, not from its name or the
// Content-Type header, which the sender can set to anything (FR-M6-02).
function detectFileType(buffer) {
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf'
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png'
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg'
  return null
}

// The shown name: no folders, no control characters, at most 200 characters.
function cleanName(header, fileType) {
  let name = ''
  try {
    name = decodeURIComponent(String(header || ''))
  } catch {
    name = ''
  }
  name = [...basename(name.replace(/\\/g, '/'))]
    .filter((c) => c.charCodeAt(0) >= 32)
    .join('')
    .trim()
    .slice(0, 200)
  return name || `document.${FILE_TYPES[fileType].ext}`
}

const PUBLIC_COLUMNS = `d.id, d.child_id, d.name, d.file_type, d.uploaded_by,
  u.name AS uploader_name, d.uploaded_at`

export function getDocument(id) {
  return db
    .prepare(
      `SELECT ${PUBLIC_COLUMNS}
       FROM documents d
       JOIN users u ON u.id = d.uploaded_by
       WHERE d.id = ?`,
    )
    .get(id)
}

// FR-M6-01, FR-M6-02: the request body is the file itself.
export function addDocument(childId, uploadedBy, body, nameHeader) {
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new DocumentError(400, 'A file is required')
  }
  if (body.length > MAX_FILE_SIZE) {
    throw new DocumentError(413, 'The file is larger than 10 MB')
  }
  const fileType = detectFileType(body)
  if (!fileType) {
    throw new DocumentError(415, 'Only PDF, JPEG and PNG files are allowed')
  }

  const storedName = `${randomUUID()}.${FILE_TYPES[fileType].ext}`
  mkdirSync(uploadDir(), { recursive: true })
  writeFileSync(join(uploadDir(), storedName), body)

  const result = db
    .prepare(
      `INSERT INTO documents (child_id, uploaded_by, name, file_type, stored_name)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(childId, uploadedBy, cleanName(nameHeader, fileType), fileType, storedName)
  return getDocument(result.lastInsertRowid)
}

// FR-M6-03: the child's documents, newest first. stored_name is never sent out.
export function listDocuments(childId) {
  return db
    .prepare(
      `SELECT ${PUBLIC_COLUMNS}
       FROM documents d
       JOIN users u ON u.id = d.uploaded_by
       WHERE d.child_id = ?
       ORDER BY d.uploaded_at DESC, d.id DESC`,
    )
    .all(childId)
}

// FR-M6-04: only a parent or a specialist linked to the child gets the file.
export function readDocument(id, user) {
  const row = db.prepare('SELECT * FROM documents WHERE id = ?').get(id)
  if (!row) throw new DocumentError(404, 'Document not found')
  if (!canAccessChild(user, findChild(row.child_id))) throw new DocumentError(403, 'Forbidden')
  let data
  try {
    data = readFileSync(join(uploadDir(), row.stored_name))
  } catch {
    throw new DocumentError(404, 'The file is no longer available')
  }
  return { name: row.name, mime: FILE_TYPES[row.file_type].mime, data }
}
