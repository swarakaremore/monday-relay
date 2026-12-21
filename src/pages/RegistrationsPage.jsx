import { Link } from 'react-router-dom'
import PageTabs from '../components/PageTabs.jsx'
import { eventsTabs } from './DiscoverEventsPage.jsx'
import { getClub } from '../data/sampleData.js'
import { useEventsStore } from '../features/clubs/ClubStore.jsx'
import { useRegistrations } from '../features/events/registrations.jsx'
import { monthShort, formatLongDate, formatTime } from '../utils/dates.js'

export default function RegistrationsPage() {
  const { ids, toggle } = useRegistrations()
  const { events } = useEventsStore()
  const registered = events.filter((e) => ids.has(e.id)).sort((a, b) => a.start - b.start)

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Events</h1>
        <p className="muted">Events you’ve registered for. This is separate from your club attendance.</p>
      </header>
      <PageTabs items={eventsTabs(true)} />

      {registered.length === 0 ? (
        <div className="empty">
          <p>You haven’t registered for any events yet.</p>
          <Link to="/events" className="btn btn--primary">Discover events</Link>
        </div>
      ) : (
        <ul className="rows">
          {registered.map((event) => {
            const club = getClub(event.clubId)
            return (
              <li key={event.id} className="row">
                <div className="datebox"><span>{monthShort(event.start)}</span><strong>{event.start.getDate()}</strong></div>
                <div className="row__main">
                  <Link to={`/events/${event.id}`} className="row__title">{event.title}</Link>
                  <small>{club.name} · {formatLongDate(event.start)}, {formatTime(event.start)} · {event.venue}</small>
                </div>
                <span className="pill pill--success">Registered</span>
                <div className="row__actions">
                  <Link to={`/events/${event.id}`} className="btn btn--ghost">Details</Link>
                  <button className="btn btn--ghost" onClick={() => toggle(event.id)}>Cancel</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
