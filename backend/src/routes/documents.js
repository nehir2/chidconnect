import express, { Router } from 'express'
import { requireAuth, requireRole } from '../auth.js'
import {
  DocumentError,
  MAX_FILE_SIZE,
  addDocument,
  listDocuments,
  readDocument,
} from '../documents.js'
import { requireLinkedAccess } from '../links.js'

export const documentsRouter = Router()

// The request body is the file itself, so no extra upload package is needed. It is
// read only after the login and link checks, and anything above 10 MB is refused
// (FR-M6-02).
const rawFile = express.raw({ type: () => true, limit: MAX_FILE_SIZE })

function handle(fn) {
  return (req, res) => {
    try {
      fn(req, res)
    } catch (err) {
      if (err instanceof DocumentError) return res.status(err.status).json({ error: err.message })
      throw err
    }
  }
}

// Header-safe form of a file name for Content-Disposition (RFC 5987).
function encodeName(name) {
  return encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  )
}

// POST /api/children/:id/documents  →  body is the file, X-File-Name its name;
// parent and linked specialists only (FR-M6-01, FR-M6-02, FR-M6-05)
documentsRouter.post(
  '/children/:id/documents',
  requireAuth,
  requireRole('parent', 'specialist'),
  requireLinkedAccess,
  rawFile,
  handle((req, res) => {
    res.status(201).json(addDocument(req.child.id, req.user.id, req.body, req.get('X-File-Name')))
  }),
)

// GET /api/children/:id/documents  →  the child's documents (FR-M6-03, FR-M6-05)
documentsRouter.get(
  '/children/:id/documents',
  requireAuth,
  requireRole('parent', 'specialist'),
  requireLinkedAccess,
  handle((req, res) => {
    res.json(listDocuments(req.child.id))
  }),
)

// GET /api/documents/:id/download  →  the file itself (FR-M6-04). The link check is
// inside readDocument, because :id here is the document's id, not the child's.
documentsRouter.get(
  '/documents/:id/download',
  requireAuth,
  requireRole('parent', 'specialist'),
  handle((req, res) => {
    const file = readDocument(Number(req.params.id), req.user)
    res.set('Content-Type', file.mime)
    res.set('Content-Disposition', `inline; filename*=UTF-8''${encodeName(file.name)}`)
    res.set('X-Content-Type-Options', 'nosniff')
    res.send(file.data)
  }),
)

// body-parser reports a file above the limit as entity.too.large.
documentsRouter.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The file is larger than 10 MB' })
  }
  next(err)
})
