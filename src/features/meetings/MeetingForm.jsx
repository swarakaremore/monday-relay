import { useState } from 'react'

const toLocalInput = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

// Create or edit/reschedule a meeting. `initial` present = editing.
export default function MeetingForm({ initial, departments, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title || '')
  const [when, setWhen] = useState(initial ? toLocalInput(initial.date) : '')
  const [location, setLocation] = useState(initial?.location || '')
  const [agenda, setAgenda] = useState(initial?.agenda || '')
  const [everyone, setEveryone] = useState(!initial || initial.participants === 'all')
  const [picked, setPicked] = useState(initial && initial.participants !== 'all' ? initial.participants : [])
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return setError('Give the meeting a title.')
    if (!when) return setError('Choose a date and time.')
    const date = new Date(when)
    const changedTime = !initial || date.getTime() !== initial.date.getTime()
    if (changedTime && date < new Date()) return setError('Choose a time in the future.')
    if (!everyone && picked.length === 0) return setError('Pick at least one department, or choose all members.')
    onSubmit({ title: title.trim(), date, location: location.trim(), agenda: agenda.trim(), participants: everyone ? 'all' : picked })
  }
  return (
    <form className="mtg-form" onSubmit={submit} aria-label={initial ? 'Edit meeting' : 'Schedule a meeting'}>
      <label className="field field--wide"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Weekly core team sync" /></label>
      <label className="field"><span>Date and time</span><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
      <label className="field"><span>Location or meeting link</span><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Room 204, or https://meet…" /></label>
      <label className="field field--wide"><span>Agenda</span><textarea rows={3} value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder="What will you cover?" /></label>
      <fieldset className="field field--wide" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 500, fontSize: 'var(--text-sm)', marginBottom: 4 }}>Who is it for?</legend>
        <div className="mtg-who">
          <label className="chip" style={{ cursor: 'pointer' }}><input type="checkbox" checked={everyone} onChange={(e) => setEveryone(e.target.checked)} /> All members</label>
          {!everyone && departments.map((d) => (
            <label key={d} className="chip" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={picked.includes(d)} onChange={(e) => setPicked(e.target.checked ? [...picked, d] : picked.filter((x) => x !== d))} /> {d}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="notice notice--error field--wide" role="alert">{error}</p>}
      <div className="mtg-form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn--primary">{initial ? 'Save changes' : 'Schedule meeting'}</button>
      </div>
    </form>
  )
}
