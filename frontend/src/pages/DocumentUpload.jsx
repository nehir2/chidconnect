import { useRef, useState } from 'react'
import { apiFetch } from '../api.js'

const MAX_SIZE = 10 * 1024 * 1024 // 10 MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png']

// A parent or linked specialist uploads a PDF, JPEG or PNG up to 10 MB (FR-M6-01).
// The browser checks type and size first for a quick message; the server checks
// again from the file's own bytes (FR-M6-02).
function DocumentUpload({ childId, token, onUploaded }) {
  const [file, setFile] = useState(null)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)

  function handleChange(event) {
    const chosen = event.target.files?.[0] || null
    setError(null)
    setFile(null)
    if (!chosen) return
    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setError('Only PDF, JPEG and PNG files are allowed')
      return
    }
    if (chosen.size > MAX_SIZE) {
      setError('The file is larger than 10 MB')
      return
    }
    setFile(chosen)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file) {
      setError('Choose a file first')
      return
    }
    setError(null)
    setSaving(true)
    try {
      const created = await apiFetch(`/api/children/${childId}/documents`, {
        token,
        method: 'POST',
        headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) },
        body: file,
      })
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      await onUploaded?.(created)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit} data-testid="document-form">
      <h4>Upload a document</h4>
      <label>
        Document file
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleChange}
        />
      </label>
      <p className="muted">PDF, JPEG or PNG, up to 10 MB.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving}>
        {saving ? 'Uploading…' : 'Upload document'}
      </button>
    </form>
  )
}

export default DocumentUpload
