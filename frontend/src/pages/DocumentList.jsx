import { useEffect, useState } from 'react'
import { API_URL, apiFetch } from '../api.js'

const TYPE_LABELS = { pdf: 'PDF', jpeg: 'JPEG', png: 'PNG' }

// The file is behind the login, so a plain link would not carry the token: fetch it
// with the Authorization header and save the result under its own name (FR-M6-04).
async function downloadFile(item, token) {
  const res = await fetch(`${API_URL}/api/documents/${item.id}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed with status ${res.status}`)
  }
  const url = URL.createObjectURL(await res.blob())
  const link = window.document.createElement('a')
  link.href = url
  link.download = item.name
  window.document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function DocumentRow({ item, token }) {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleDownload() {
    setError(null)
    setBusy(true)
    try {
      await downloadFile(item, token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="list-row panel" data-testid="document-item">
      <div>
        <strong>{item.name}</strong>
        <span className="muted">
          {' '}
          · {TYPE_LABELS[item.file_type]} · {item.uploader_name} · {item.uploaded_at.slice(0, 10)}
        </span>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="row-actions">
        <button type="button" className="link-button" onClick={handleDownload} disabled={busy}>
          Download
        </button>
      </div>
    </li>
  )
}

// The child's documents, newest first (FR-M6-03).
function DocumentList({ childId, token }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    apiFetch(`/api/children/${childId}/documents`, { token })
      .then((data) => {
        if (!cancelled) setItems(data)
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

  if (loading) return <p>Loading…</p>
  if (error) return <p className="error">{error}</p>
  if (items.length === 0) return <p>No documents yet.</p>

  return (
    <ul className="plain-list" data-testid="document-list">
      {items.map((item) => (
        <DocumentRow key={item.id} item={item} token={token} />
      ))}
    </ul>
  )
}

export default DocumentList
