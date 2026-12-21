import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useClub } from '../features/clubs/ClubStore.jsx'
import { useNotifications } from '../features/notifications/notifications.jsx'
import MeetingForm from '../features/meetings/MeetingForm.jsx'
import { isForMember, meetingStatus, recipients } from '../features/meetings/meetingUtils.js'
import { formatLongDate, formatTime } from '../utils/dates.js'

const tabs = [['upcoming', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]

export default function MeetingsPage() {
  const { user } = useAuth()
  const { club, base, isLead, myMember, meetings, departments, members, addMeeting } = useClub()
  const { notify } = useNotifications()
  const [tab, setTab] = useState('upcoming')
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')

  const visible = meetings.filter((m) => isForMember(m, isLead, myMember))
  const byTab = (t) => visible.filter((m) => meetingStatus(m) === t).sort((a, b) => (t === 'upcoming' ? a.date - b.date : b.date - a.date))
  const list = byTab(tab)

  const create = (values) => {
    addMeeting(values)
    const to = recipients(values, members, user.id)
    if (to.length) notify(to, { text: `${user.name} scheduled “${values.title}” for ${formatLongDate(values.date)}, ${formatTime(values.date)}`, clubId: club.id, link: `${base}/meetings` })
    setCreating(false)
    setNotice(`“${values.title}” is scheduled${to.length ? ' and the people it’s for have been notified' : ''}.`)
  }

  return (
    <div className="page">
      <header className="page__head" style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)', alignItems: 'flex-start' }}>
        <div><h1 className="page__title">Meetings</h1><p className="muted">{isLead ? `Schedule and manage ${club.name} meetings. Attendance for each meeting starts from its page.` : `Meetings for you in ${club.name}.`}</p></div>
        {isLead && !creating && <button className="btn btn--primary" onClick={() => { setCreating(true); setNotice('') }}>Schedule meeting</button>}
      </header>
      {notice && <p className="notice notice--ok" role="status">{notice}</p>}
      {creating && <MeetingForm departments={departments} onSubmit={create} onCancel={() => setCreating(false)} />}

      <div className="chips" role="group" aria-label="Meeting status">
        {tabs.map(([key, label]) => <button key={key} className={`chip ${tab === key ? 'is-active' : ''}`} aria-pressed={tab === key} onClick={() => setTab(key)}>{label} ({byTab(key).length})</button>)}
      </div>

      {list.length === 0 ? <div className="empty"><p>{tab === 'upcoming' ? 'No upcoming meetings.' : tab === 'completed' ? 'No completed meetings yet.' : 'No cancelled meetings.'}</p></div> : (
        <ul className="mtg-list">
          {list.map((m) => (
            <li key={m.id}>
              <Link to={`${base}/meetings/${m.id}`} className={`mtg-row ${m.status === 'cancelled' ? 'is-cancelled' : ''}`}>
                <span className="agenda__date"><small>{m.date.toLocaleString('en-IN', { month: 'short' })}</small><strong>{m.date.getDate()}</strong></span>
                <span><strong>{m.title}</strong><small>{formatLongDate(m.date).split(',')[0]} · {formatTime(m.date)}{m.location ? ` · ${m.location}` : ''}{m.participants !== 'all' ? ` · ${m.participants.join(', ')}` : ''}</small></span>
                {m.attendance && <span className="tag tag--meeting">Attendance {m.attendance.status === 'open' ? 'open' : 'taken'}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
