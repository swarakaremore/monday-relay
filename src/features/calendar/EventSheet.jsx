import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useAllClubState } from '../clubs/ClubStore.jsx'
import { getClub } from '../../data/sampleData.js'
import { getDataset } from '../../data/clubDatasets.js'
import { CATEGORIES } from './calendarModel.js'
import { formatTime } from '../../utils/dates.js'

const isUrl = (v) => /^https?:\/\//.test(v)

// Detail panel for the selected calendar item.
export default function EventSheet({ item, onClose, onEdit, onDelete }) {
  const { roleIn } = useAuth()
  const state = useAllClubState()
  const [confirming, setConfirming] = useState(false)
  const club = getClub(item.clubId)
  const member = roleIn(item.clubId)
  const resources = member ? (state[item.clubId]?.resources || []).filter((r) => r.pinned).slice(0, 3) : []
  const members = getDataset(item.clubId)?.members.length
  const dayText = item.start.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const timeText = item.allDay ? 'All day' : `${formatTime(item.start)} to ${formatTime(item.end)}`
  const attendees = item.kind === 'event'
    ? `${item.extra.registeredCount + (item.extra.registered ? 1 : 0)} of ${item.extra.capacity} registered`
    : item.kind === 'meeting' && member && members ? `All ${members} club members` : null
  return (
    <aside className="cal-sheet" aria-label="Event details">
      <div className="cal-sheet__bar">
        <span className={`cal-tag cal-ev--${item.category}`}>{CATEGORIES[item.category].label}{item.extra.draft ? ' · Draft' : ''}</span>
        <button className="icon-btn icon-btn--sm" aria-label="Close details" onClick={onClose}><Icon name="close" size={16} /></button>
      </div>
      <h2>{item.title}</h2>
      <dl className="cal-sheet__facts">
        <div><dt>When</dt><dd>{dayText}<br />{timeText}{item.extra.repeat === 'weekly' ? ' · Repeats weekly' : ''}</dd></div>
        {item.location && <div><dt>Where</dt><dd>{isUrl(item.location) ? <a href={item.location} target="_blank" rel="noopener noreferrer">Join meeting</a> : item.location}</dd></div>}
        <div><dt>Club</dt><dd>{club?.name}</dd></div>
        {attendees && <div><dt>Attendees</dt><dd>{attendees}</dd></div>}
      </dl>
      {item.description && <p className="cal-sheet__desc">{item.description}</p>}
      {resources.length > 0 && (
        <div className="cal-sheet__res"><strong>Resources</strong>
          <ul>{resources.map((r) => <li key={r.id}><Link to={`/club/${item.clubId}/resources`}>{r.title}</Link></li>)}</ul>
        </div>
      )}
      <div className="cal-sheet__actions">
        {item.href && <Link to={item.href} className="btn btn--ghost">{item.kind === 'task' ? 'Open in Tasks' : 'Open event page'}</Link>}
        {item.editable && !confirming && <button className="btn btn--ghost" onClick={() => onEdit(item)}>Edit</button>}
        {item.editable && !confirming && <button className="btn btn--ghost" onClick={() => setConfirming(true)}>Delete</button>}
        {confirming && (
          <div className="cal-sheet__confirm" role="alert">
            <span>{item.extra.repeat === 'weekly' ? 'Delete the whole series?' : 'Delete this?'}</span>
            <button className="btn btn--primary" onClick={() => onDelete(item)}>Confirm delete</button>
            <button className="btn btn--ghost" onClick={() => setConfirming(false)}>Keep</button>
          </div>
        )}
      </div>
    </aside>
  )
}
