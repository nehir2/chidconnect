import { useState } from 'react'
import { apiFetch } from '../api.js'

// A linked specialist adds a dated observation about the child (FR-M5-01).
// The server validates everything again; the form only shows its error message.
function EntryForm({ childId, token, onAdded }) {
  const [date, setDate] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const created = await apiFetch(`/api/children/${childId}/entries`, {
        token,
        method: 'POST',
        body: JSON.stringify({ entry_date: date, content: content.trim() }),
      })
      setContent('')
      await onAdded?.(created)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit} data-testid="entry-form">
      <h4>Add an observation</h4>
      <label>
        Entry date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        Observation text
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} required />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving}>
        {saving ? 'Adding…' : 'Add entry'}
      </button>
    </form>
  )
}

export default EntryForm
