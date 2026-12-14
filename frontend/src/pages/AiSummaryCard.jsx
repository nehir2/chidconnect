import { useState } from 'react'
import { apiFetch } from '../api.js'

// Dates are 'YYYY-MM-DD' strings built from local parts (as in WeeklySchedule),
// so the browser's time zone never shifts a day.
function toISO(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function addDays(value, days) {
  const [year, month, day] = value.split('-').map(Number)
  return toISO(new Date(year, month - 1, day + days))
}

function mondayOf(value) {
  const [year, month, day] = value.split('-').map(Number)
  const weekday = (new Date(year, month - 1, day).getDay() + 6) % 7 // Monday = 0
  return addDays(value, -weekday)
}

function formatDay(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const SOURCE_LABELS = { event: 'Event', task: 'Task', entry: 'Observation' }

// M8: AI summary of one child's week for the parent or a linked specialist (FR-M8-01).
// The server writes it for the viewer's role (FR-M8-02); the card shows the "AI-generated"
// label (FR-M8-04), links every source record (FR-M8-03): an event in WeeklySchedule, a task in
// TaskList or a specialist observation in EntryList; and it explains when it is unavailable
// (FR-M8-07). It is generated only on request, so opening the page never uses model quota.
function AiSummaryCard({ child, token }) {
  const [weekStart, setWeekStart] = useState(() => mondayOf(toISO(new Date())))
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  function changeWeek(days) {
    setWeekStart((start) => addDays(start, days))
    setSummary(null)
    setError(null)
  }

  async function generate() {
    setLoading(true)
    setSummary(null)
    setError(null)
    try {
      setSummary(await apiFetch(`/api/children/${child.id}/ai-summary?week=${weekStart}`, { token }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="panel" data-testid="ai-summary">
      <div className="stats-header">
        <h3>AI summary of {child.name}'s week</h3>
        <div className="week-picker">
          <button type="button" className="link-button" aria-label="Previous week" disabled={loading} onClick={() => changeWeek(-7)}>
            ‹
          </button>
          <span className="small" data-testid="week-label">
            {formatDay(weekStart)} – {formatDay(addDays(weekStart, 6))}
          </span>
          <button type="button" className="link-button" aria-label="Next week" disabled={loading} onClick={() => changeWeek(7)}>
            ›
          </button>
        </div>
      </div>

      <button type="button" className="primary-button" onClick={generate} disabled={loading}>
        {loading ? 'Generating…' : summary ? 'Generate again' : 'Get AI summary'}
      </button>

      {error && (
        <p className="error" role="alert">
          The AI summary is unavailable: {error}
        </p>
      )}

      {summary && (
        <div className="ai-result">
          <span className="ai-badge" data-testid="ai-label">
            {summary.label}
          </span>
          <p className="ai-text" data-testid="ai-text">
            {summary.text}
          </p>
          <p className="muted small">
            This is a suggestion to help you review the week, not a diagnosis or treatment advice. Check it against the
            records below.
          </p>
          {summary.sources.length > 0 && (
            <>
              <h4>Source records</h4>
              <ul className="ai-sources" data-testid="ai-sources">
                {summary.sources.map((source) => (
                  <li key={`${source.type}-${source.id}`}>
                    <a href={`#${source.type}-${source.id}`}>
                      {SOURCE_LABELS[source.type] ?? source.type}: {source.title}
                    </a>{' '}
                    <span className="muted small">· {formatDay(source.date)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default AiSummaryCard
