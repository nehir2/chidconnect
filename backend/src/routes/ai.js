import { Router } from 'express'
import { AiError, generateWeeklySummary } from '../ai.js'
import { requireAuth, requireRole } from '../auth.js'
import { EventError } from '../events.js'
import { requireLinkedAccess } from '../links.js'
import { weekRecords } from '../summary.js'

export const aiRouter = Router()

// GET /api/children/:id/ai-summary?week=YYYY-MM-DD  (any day of the wanted week; default: this week)
// Parent and linked specialists only; each gets their own prompt (FR-M8-01, FR-M8-02).
aiRouter.get(
  '/children/:id/ai-summary',
  requireAuth,
  requireRole('parent', 'specialist'),
  requireLinkedAccess,
  async (req, res) => {
    try {
      const { week, records } = weekRecords(req.child.id, req.query.week)
      const summary = await generateWeeklySummary({ role: req.user.role, records })
      res.json({ week, ...summary })
    } catch (err) {
      if (err instanceof AiError || err instanceof EventError) {
        return res.status(err.status).json({ error: err.message })
      }
      throw err
    }
  },
)
