import { db } from './db.js'
import { listEventsForWeek } from './events.js'

// M8: the records of one child's Monday–Sunday week that the AI summary is built from.
// FR-M8-03: the route only calls this for the child's parent or a currently linked
// specialist, and both may see all of the child's events and tasks (M3, M4).
// M5 specialist entries join here once M5 adds its table.
export function weekRecords(childId, day) {
  const { week_start: start, week_end: end, events } = listEventsForWeek(childId, day)

  const tasks = db
    .prepare(
      `SELECT * FROM tasks
       WHERE child_id = ? AND due_date BETWEEN ? AND ?
       ORDER BY due_date, id`,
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
  ].sort((a, b) => a.date.localeCompare(b.date))

  return { week: { start, end }, records }
}
