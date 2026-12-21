import { useMemo } from 'react'
import PageTabs from '../components/PageTabs.jsx'
import CalendarApp from '../features/calendar/CalendarApp.jsx'
import { eventsTabs } from './DiscoverEventsPage.jsx'
import { allClubIds } from '../features/calendar/calendarModel.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { getDataset } from '../data/clubDatasets.js'

// College-wide calendar. Public visitors see published public events; people in clubs also see
// that club's meetings, deadlines and tasks. Leads can create in the clubs they lead.
export default function CollegeCalendarPage() {
  const { isSignedIn, memberships } = useAuth()
  const leadClubIds = useMemo(() => memberships.filter((m) => m.role === 'lead' && getDataset(m.clubId)).map((m) => m.clubId), [memberships])
  return (
    <div className="page page--cal">
      <header className="page__head"><h1 className="page__title">Events</h1><p className="muted">Everything happening across campus{isSignedIn ? ', plus your clubs’ meetings and deadlines' : ''}.</p></header>
      <PageTabs items={eventsTabs(isSignedIn)} />
      <CalendarApp scope={allClubIds} leadClubIds={leadClubIds} />
    </div>
  )
}
