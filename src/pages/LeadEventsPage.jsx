import { useState } from 'react'
import ClubTabs from '../components/ClubTabs.jsx'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'
import { eventCategories } from '../data/sampleData.js'
import { formatLongDate, formatTime } from '../utils/dates.js'

const toInput = (d) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const blank = { title: '', category: eventCategories[0], start: '', venue: '', capacity: 100, description: '' }

function EventForm({ initial, onSave, onCancel }) {
  const [values, setValues] = useState(initial ? { ...initial, start: toInput(initial.start) } : blank)
  const [error, setError] = useState('')
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    if (!values.title.trim() || !values.venue.trim() || !values.start) return setError('Add a title, a venue and a date and time.')
    if (Number(values.capacity) < 1) return setError('Capacity must be at least 1.')
    onSave({ ...values, title: values.title.trim(), venue: values.venue.trim(), start: new Date(values.start), capacity: Number(values.capacity) })
  }

  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2>{initial ? 'Edit event' : 'New event'}</h2>
      <label className="field field--wide"><span>Title</span><input value={values.title} onChange={set('title')} /></label>
      <label className="field"><span>Category</span>
        <select value={values.category} onChange={set('category')}>{eventCategories.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="field"><span>Date and time</span><input type="datetime-local" value={values.start} onChange={set('start')} /></label>
      <label className="field"><span>Venue</span><input value={values.venue} onChange={set('venue')} /></label>
      <label className="field"><span>Capacity</span><input type="number" min="1" value={values.capacity} onChange={set('capacity')} /></label>
      <label className="field field--wide"><span>Description</span><textarea rows="3" value={values.description} onChange={set('description')} /></label>
      <p className="muted field--wide">Poster and cover images are uploaded once file storage is connected.</p>
      {error && <p className="notice field--wide" role="alert">{error}</p>}
      <div className="form-actions field--wide">
        <button type="submit" className="btn btn--primary">{initial ? 'Save changes' : 'Create event (as draft)'}</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function LeadEventsPage() {
  const { events, addEvent, updateEvent, members } = useLeadData()
  const [editing, setEditing] = useState(null) // null | 'new' | event id
  const [openRegs, setOpenRegs] = useState(null)
  const now = new Date()
  const sorted = [...events].sort((a, b) => b.start - a.start)
  const editingEvent = events.find((e) => e.id === editing)

  const save = (values) => {
    if (editingEvent) updateEvent(editingEvent.id, values)
    else addEvent(values)
    setEditing(null)
  }

  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Calendar</h1>
          <p className="muted">Published events appear on the public Events page. Drafts are visible only to you.</p>
        </div>
        {!editing && <button className="btn btn--primary" onClick={() => setEditing('new')}>New event</button>}
      </header>
      <ClubTabs />

      {editing && <EventForm key={editing} initial={editingEvent} onSave={save} onCancel={() => setEditing(null)} />}

      <ul className="rows">
        {sorted.map((e) => {
          const past = e.start < now
          const status = past ? { label: 'Completed', cls: '' } : e.published ? { label: 'Published', cls: 'pill--success' } : { label: 'Draft', cls: 'pill--neutral' }
          return (
            <li key={e.id} className="row row--stack">
              <div className="row__line">
                <div className="row__main">
                  <strong>{e.title}</strong>
                  <small>{e.category} · {formatLongDate(e.start)}, {formatTime(e.start)} · {e.venue}</small>
                </div>
                <span className={`pill ${status.cls}`}>{status.label}</span>
                <span className="muted">{e.registeredCount} of {e.capacity} registered</span>
                <div className="row__actions">
                  <button className="btn btn--ghost" onClick={() => setEditing(e.id)}>Edit</button>
                  {!past && <button className="btn btn--ghost" onClick={() => updateEvent(e.id, { published: !e.published })}>{e.published ? 'Unpublish' : 'Publish'}</button>}
                  <button className="btn btn--ghost" onClick={() => setOpenRegs(openRegs === e.id ? null : e.id)} aria-expanded={openRegs === e.id}>Registrations</button>
                </div>
              </div>
              {openRegs === e.id && (
                <div className="regs">
                  {e.registeredCount === 0 ? <p className="muted">No registrations yet.</p> : (
                    <>
                      <p className="muted">Sample names shown. Real registrations list each person’s name and email.</p>
                      <p>{members.slice(0, Math.min(8, e.registeredCount)).map((m) => m.name).join(', ')}{e.registeredCount > 8 ? ` and ${e.registeredCount - 8} more` : ''}</p>
                    </>
                  )}
                  <p className="muted">Event registrations are separate from club attendance.</p>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
