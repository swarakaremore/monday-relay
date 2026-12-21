import { useMemo } from 'react'
import ClubTabs from '../components/ClubTabs.jsx'
import EventCard from '../components/EventCard.jsx'
import CalendarApp from '../features/calendar/CalendarApp.jsx'
import LeadEventsPage from './LeadEventsPage.jsx'
import { useClub } from '../features/clubs/ClubStore.jsx'

// The club's calendar: events, meetings, deadlines and tasks, scoped to THIS club. Leads can create and edit.
export function CalendarPage() {
  const { clubId, isLead } = useClub()
  const scope = useMemo(() => [clubId], [clubId])
  const leadClubIds = useMemo(() => (isLead ? [clubId] : []), [isLead, clubId])
  return (
    <div className="page page--cal">
      <header className="page__head"><h1 className="page__title">Calendar</h1></header>
      <ClubTabs />
      <CalendarApp scope={scope} leadClubIds={leadClubIds} />
    </div>
  )
}

// Events tab. Members see the club's published events; leads manage them.
export function ClubEventsPage() {
  const { isLead, events } = useClub()
  if (isLead) return <LeadEventsPage />
  const upcoming = events.filter((e) => e.published && e.start >= new Date())
  return (
    <div className="page">
      <header className="page__head"><h1 className="page__title">Calendar</h1><p className="muted">Events hosted by your club.</p></header>
      <ClubTabs />
      {upcoming.length === 0 ? <div className="empty"><p>No upcoming events.</p></div> : <div className="event-grid">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>}
    </div>
  )
}
