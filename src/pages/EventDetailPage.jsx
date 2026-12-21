import { Link, useLocation, useParams } from 'react-router-dom'
import ImageCarousel from '../features/events/ImageCarousel.jsx'
import { getClub } from '../data/sampleData.js'
import { useEventsStore } from '../features/clubs/ClubStore.jsx'
import { useRegistrations, registrationStatus, registeredCount } from '../features/events/registrations.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { loginPath, withNext } from '../auth/navigation.js'
import { formatLongDate, formatTime } from '../utils/dates.js'

export default function EventDetailPage() {
  const { eventId } = useParams()
  const location = useLocation()
  const { events } = useEventsStore()
  const { ids, toggle } = useRegistrations()
  const { isSignedIn, isMemberOf, isLeadOf } = useAuth()
  const event = events.find((e) => e.id === eventId)
  // Drafts: only the hosting club's leads. Members-only events: only that club's members.
  const visible = event && (event.published || isLeadOf(event.clubId)) && (!event.membersOnly || isMemberOf(event.clubId))
  if (!visible) {
    return (
      <div className="page">
        <h1 className="page__title">Event not found</h1>
        <p className="muted">This event doesn’t exist or isn’t available to you.</p>
        <Link to="/events" className="btn btn--ghost" style={{ justifySelf: 'start' }}>Back to events</Link>
      </div>
    )
  }
  const club = getClub(event.clubId)
  const isRegistered = ids.has(event.id)
  const status = registrationStatus(event, isRegistered)
  const count = registeredCount(event, isRegistered)
  const end = new Date(event.start.getTime() + event.hours * 3600000)
  const isFull = status.label === 'Full'
  const past = event.start < new Date()

  let action
  if (!event.published) action = <p className="notice">This is a draft. Students can’t see or register for it until it’s published.</p>
  else if (past) action = <p className="notice">This event has finished.</p>
  else if (!isSignedIn) action = (
    <>
      <Link to={loginPath(location.pathname)} className="btn btn--primary btn--block">Log in to register</Link>
      <p className="muted">New to Relay? <Link to={withNext('/signup', location.pathname)}>Create an account</Link>. You’ll come straight back here.</p>
    </>
  )
  else action = (
    <button className={`btn btn--block ${isRegistered ? 'btn--ghost' : 'btn--primary'}`} disabled={isFull} onClick={() => toggle(event.id)}>
      {isRegistered ? 'Cancel registration' : isFull ? 'Event is full' : 'Register'}
    </button>
  )
  return (
    <div className="page">
      <Link to="/events" className="back-link">‹ All events</Link>
      <div className="detail">
        <div className="detail__main">
          <ImageCarousel event={event} club={club} />
          <h2>About this event</h2>
          <p className="detail__text">{event.description}</p>
        </div>
        <aside className="panel detail__side">
          <span className={`pill pill--${status.tone}`}>{status.label}</span>
          <h1 className="detail__title">{event.title}</h1>
          <p className="muted">Hosted by <Link to={`/clubs/${club.id}`}>{club.name}</Link>{event.membersOnly ? ' · Members only' : ''}</p>
          <dl className="facts">
            <div><dt>Date</dt><dd>{formatLongDate(event.start)}</dd></div>
            <div><dt>Time</dt><dd>{formatTime(event.start)} to {formatTime(end)}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue}</dd></div>
            <div><dt>Category</dt><dd>{event.category}</dd></div>
          </dl>
          <div>
            <p className="muted">{count} of {event.capacity} registered</p>
            <div className="progress"><span style={{ width: `${Math.min(100, (count / event.capacity) * 100)}%` }} /></div>
          </div>
          {action}
          <p className="muted">Registering doesn’t make you a club member, and it’s separate from club attendance.</p>
        </aside>
      </div>
    </div>
  )
}
