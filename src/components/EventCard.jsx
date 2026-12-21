import { Link } from 'react-router-dom'
import EventCover from './EventCover.jsx'
import { getClub } from '../data/sampleData.js'
import { monthShort, formatTime } from '../utils/dates.js'
import { useRegistrations, registrationStatus } from '../features/events/registrations.jsx'

export default function EventCard({ event, compact = false }) {
  const { ids } = useRegistrations()
  const club = getClub(event.clubId)
  const status = registrationStatus(event, ids.has(event.id))
  return (
    <Link to={`/events/${event.id}`} className={`event-card ${compact ? 'event-card--compact' : ''}`}>
      <div className="event-card__media">
        <EventCover event={event} club={club} />
        <span className="datebadge"><small>{monthShort(event.start)}</small><strong>{event.start.getDate()}</strong></span>
      </div>
      <div className="event-card__body">
        <h3>{event.title}</h3>
        <p className="muted">{formatTime(event.start)} · {event.venue}</p>
        <p className="muted">{club.name}</p>
        <span className={`pill pill--${status.tone}`}>{status.label}</span>
      </div>
    </Link>
  )
}
