import { Router } from 'express'
import { requireAuth, requireRole } from '../auth.js'
import { EntryError, addEntry, listEntries, updateEntry } from '../entries.js'
import { requireLinkedAccess } from '../links.js'

export const entriesRouter = Router()

function handle(fn) {
  return (req, res) => {
    try {
      fn(req, res)
    } catch (err) {
      if (err instanceof EntryError) return res.status(err.status).json({ error: err.message })
      throw err
    }
  }
}

// GET /api/children/:id/entries  →  parent and linked specialists; the child gets 403 (FR-M5-04, FR-M5-05)
entriesRouter.get(
  '/children/:id/entries',
  requireAuth,
  requireRole('parent', 'specialist'),
  requireLinkedAccess,
  handle((req, res) => {
    res.json(listEntries(req.child.id))
  }),
)

// POST /api/children/:id/entries  { entry_date, content }  →  linked specialist only (FR-M5-01)
entriesRouter.post(
  '/children/:id/entries',
  requireAuth,
  requireRole('specialist'),
  requireLinkedAccess,
  handle((req, res) => {
    res.status(201).json(addEntry(req.child.id, req.user.id, req.body || {}))
  }),
)

// PUT /api/entries/:id  →  the author edits their own entry (FR-M5-02, FR-M5-03)
entriesRouter.put(
  '/entries/:id',
  requireAuth,
  requireRole('specialist'),
  handle((req, res) => {
    res.json(updateEntry(Number(req.params.id), req.user, req.body || {}))
  }),
)
