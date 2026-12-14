import { db } from './db.js'
import { listEventsForWeek } from './events.js'

// An observation can be up to 2000 characters; its source link shows only the start.
const TITLE_LENGTH = 60

function shorten(text) {
  return text.length > TITLE_LENGTH ? `${text.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : text
}

// M8: the records of one child's Monday–Sunday week that the AI summary is built from:
// events (M3), tasks due in the week (M4) and specialist observations (M5).
// FR-M8-03: the route only calls this for the child's parent or a currently linked
// specialist, and both may see all of these records (FR-M5-04). The child, who must
// not see observations (FR-M5-05), cannot request a summary.
export function weekRecords(childId, day) {
  const { week_start: start, week_end: end, events } = listEventsForWeek(childId, day)

  const tasks = db
    .prepare(
      `SELECT * FROM tasks
       WHERE child_id = ? AND due_date BETWEEN ? AND ?
       ORDER BY due_date, id`,
    )
    .all(childId, start, end)

  const entries = db
    .prepare(
      `SELECT e.id, e.entry_date, e.content, u.name AS author_name
       FROM specialist_entries e
       JOIN users u ON u.id = e.created_by
       WHERE e.child_id = ? AND e.entry_date BETWEEN ? AND ?
       ORDER BY e.entry_date, e.id`,
    )
    .all(childId, start, end)

  const records = [
    ...events.map((e) => ({
      type: 'event',
      id: e.id,
      date: e.event_date,
      title: e.title,
      details: `${e.start_time}–${e.end_time}`,
    })),
    ...tasks.map((t) => ({
      type: 'task',
      id: t.id,
      date: t.due_date,
      title: t.title,
      details: [t.development_area, t.status, t.description].filter(Boolean).join(', '),
    })),
    // The title is the start of the text (for the source link); the model gets the whole text.
    ...entries.map((e) => ({
      type: 'entry',
      id: e.id,
      date: e.entry_date,
      title: shorten(e.content),
      details:
        e.content.length > TITLE_LENGTH
          ? `observation by ${e.author_name}: ${e.content}`
          : `observation by ${e.author_name}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date))

  return { week: { start, end }, records }
}
