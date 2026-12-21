import { useMemo } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useEventsStore, useAllClubState } from '../clubs/ClubStore.jsx'
import { useRegistrations } from '../events/registrations.jsx'
import { buildCalendarItems } from './calendarModel.js'

// Every calendar item the current person may see for these clubs. The full calendar and the dashboard preview share it.
export function useCalendarItems(scope) {
  const { user, roleIn } = useAuth()
  const { events } = useEventsStore()
  const clubState = useAllClubState()
  const { ids: registeredIds } = useRegistrations()
  return useMemo(() => buildCalendarItems({ scope, events, clubState, user, roleIn, registeredIds }), [scope, events, clubState, user, roleIn, registeredIds])
}
