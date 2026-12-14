import { useEffect, useState } from 'react'
import { apiFetch } from '../api.js'

const byDate = (a, b) => a.entry_date.localeCompare(b.entry_date) || a.id - b.id

// One observation. The author gets an Edit button (FR-M5-02, FR-M5-03);
// an entry that was changed shows an "edited" mark. The id="entry-<id>" is the
// target of the AI summary's source links (FR-M8-04).
function EntryRow({ entry, token, canEdit, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [date, setDate] = useState(entry.entry_date)
  const [content, setContent] = useState(entry.content)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  function cancel() {
    setDate(entry.entry_date)
    setContent(entry.content)
    setError(null)
    setEditing(false)
  }

  async function handleSave(event) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const updated = await apiFetch(`/api/entries/${entry.id}`, {
        token,
        method: 'PUT',
        body: JSON.stringify({ entry_date: date, content: content.trim() }),
      })
      setEditing(false)
      onSaved(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <li id={`entry-${entry.id}`} className="panel" data-testid="entry-item">
        <form className="inline-form" onSubmit={handleSave}>
          <label>
            Change date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            Change text
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} required />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="link-button" onClick={cancel}>
            Cancel
          </button>
        </form>
      </li>
    )
  }

  return (
    <li id={`entry-${entry.id}`} className="list-row panel" data-testid="entry-item">
      <div>
        <strong>{entry.entry_date}</strong> <span className="muted">· {entry.author_name}</span>
        {entry.edited_at && <span className="muted"> · edited</span>}
        <p>{entry.content}</p>
      </div>
      {canEdit && (
        <div className="row-actions">
          <button type="button" className="link-button" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
      )}
    </li>
  )
}

// The child's observations in date order (FR-M5-04). canEdit is true for a
// specialist; only entries written by userId get the Edit button.
function EntryList({ childId, token, userId, canEdit = false }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    apiFetch(`/api/children/${childId}/entries`, { token })
      .then((data) => {
        if (!cancelled) setEntries(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [childId, token])

  function handleSaved(updated) {
    setEntries((list) => list.map((e) => (e.id === updated.id ? updated : e)).sort(byDate))
  }

  if (loading) return <p>Loading…</p>
  if (error) return <p className="error">{error}</p>
  if (entries.length === 0) return <p>No observations yet.</p>

  return (
    <ul className="plain-list" data-testid="entry-list">
      {entries.map((entry) => (
        <EntryRow
          key={entry.id}
          entry={entry}
          token={token}
          canEdit={canEdit && entry.created_by === userId}
          onSaved={handleSaved}
        />
      ))}
    </ul>
  )
}

export default EntryList
