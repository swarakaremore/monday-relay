import { useEffect, useState } from 'react'
import { eventCategories, getClub } from '../../data/sampleData.js'
import { fromInputs, toDateInput, toTimeInput } from './calendarModel.js'

// Create or edit an event, meeting or deadline. Only reachable for leads; the store/database still decide.
export default function EventDialog({ mode, initial, leadClubIds, onSave, onClose }) {
  const [f, setF] = useState(initial)
  const [error, setError] = useState('')
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const timed = f.kind !== 'deadline' && !f.allDay
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return setError('Add a title.')
    if (!f.date) return setError('Choose a date.')
    const start = f.kind === 'deadline' || f.allDay ? fromInputs(f.date, '00:00') : fromInputs(f.date, f.start)
    const end = timed ? fromInputs(f.date, f.end) : start
    if (timed && end <= start) return setError('The end time must be after the start time.')
    if (f.kind === 'event' && !(Number(f.capacity) > 0)) return setError('Capacity must be a number above zero.')
    onSave({ ...f, title: f.title.trim(), start, end, allDay: f.kind === 'deadline' || f.allDay })
  }
  return (
    <div className="cal-modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="cal-dialog" role="dialog" aria-modal="true" aria-label={mode === 'edit' ? 'Edit entry' : 'Create entry'} onSubmit={submit}>
        <h2>{mode === 'edit' ? 'Edit' : 'Create'}</h2>
        {mode === 'create' && (
          <div className="seg" role="group" aria-label="Type">
            {[['event', 'Event'], ['meeting', 'Meeting'], ['deadline', 'Deadline']].map(([k, l]) => (
              <button type="button" key={k} className={f.kind === k ? 'is-active' : ''} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{l}</button>
            ))}
          </div>
        )}
        <label className="field"><span>Title</span><input value={f.title} onChange={set('title')} autoFocus /></label>
        {leadClubIds.length > 1 && mode === 'create' && (
          <label className="field"><span>Club</span><select value={f.clubId} onChange={set('clubId')}>{leadClubIds.map((id) => <option key={id} value={id}>{getClub(id).name}</option>)}</select></label>
        )}
        <div className="cal-dialog__row">
          <label className="field"><span>Date</span><input type="date" value={f.date} onChange={set('date')} /></label>
          {f.kind !== 'deadline' && <label className="field field--check"><input type="checkbox" checked={f.allDay} onChange={set('allDay')} /><span>All day</span></label>}
        </div>
        {timed && (
          <div className="cal-dialog__row">
            <label className="field"><span>Start</span><input type="time" value={f.start} onChange={set('start')} /></label>
            <label className="field"><span>End</span><input type="time" value={f.end} onChange={set('end')} /></label>
          </div>
        )}
        <label className="field"><span>{f.kind === 'event' ? 'Venue' : 'Location or meeting link'}</span><input value={f.location} onChange={set('location')} /></label>
        <label className="field"><span>Description</span><textarea rows="3" value={f.description} onChange={set('description')} /></label>
        {f.kind === 'meeting' && (
          <label className="field"><span>Repeat</span><select value={f.repeat} onChange={set('repeat')}><option value="none">Does not repeat</option><option value="weekly">Every week (12 weeks)</option></select></label>
        )}
        {f.kind === 'event' && (
          <div className="cal-dialog__row">
            <label className="field"><span>Category</span><select value={f.category} onChange={set('category')}>{eventCategories.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="field"><span>Capacity</span><input type="number" min="1" value={f.capacity} onChange={set('capacity')} /></label>
          </div>
        )}
        {f.kind === 'event' && mode === 'create' && <p className="muted">New events are saved as drafts. Publish them from the Events tab when they’re ready.</p>}
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <div className="form-actions"><button type="submit" className="btn btn--primary">{mode === 'edit' ? 'Save changes' : 'Create'}</button><button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </div>
  )
}

export const blankEntry = (clubId, date = new Date()) => {
  const end = new Date(date.getTime() + 3600000)
  return { kind: 'event', clubId, title: '', date: toDateInput(date), allDay: false, start: toTimeInput(date), end: toTimeInput(end), location: '', description: '', repeat: 'none', category: eventCategories[0], capacity: 100 }
}
export const entryFromItem = (item) => ({
  kind: item.kind, clubId: item.clubId, title: item.title, date: toDateInput(item.start), allDay: item.allDay, start: toTimeInput(item.start), end: toTimeInput(item.end),
  location: item.location || '', description: item.description || '', repeat: item.extra.repeat || 'none', category: item.extra.eventCategory || eventCategories[0], capacity: item.extra.capacity || 100,
})
