import { createContext, useContext, useMemo, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'
import { initialRegistrations } from '../../data/sampleData.js'

// Event registrations belong to the signed-in student. Registering never gives club membership.
// In memory for now; the database function register_for_event() enforces capacity and rules later.
const RegistrationsContext = createContext(null)
const NONE = new Set()

export function RegistrationsProvider({ children }) {
  const { user } = useAuth()
  const [byUser, setByUser] = useState(() => Object.fromEntries(Object.entries(initialRegistrations).map(([id, list]) => [id, new Set(list)])))
  const ids = (user && byUser[user.id]) || NONE
  const value = useMemo(() => ({
    ids,
    toggle: (eventId) => {
      if (!user) return // signed-out visitors are sent to log in by the page
      setByUser((prev) => {
        const next = new Set(prev[user.id] || [])
        next.has(eventId) ? next.delete(eventId) : next.add(eventId)
        return { ...prev, [user.id]: next }
      })
    },
  }), [ids, user])
  return <RegistrationsContext.Provider value={value}>{children}</RegistrationsContext.Provider>
}
export const useRegistrations = () => useContext(RegistrationsContext)
export const registeredCount = (event, isRegistered) => event.registeredCount + (isRegistered ? 1 : 0)
export function registrationStatus(event, isRegistered) {
  if (isRegistered) return { label: 'Registered', tone: 'success' }
  if (event.registeredCount >= event.capacity) return { label: 'Full', tone: 'neutral' }
  if (event.closingSoon) return { label: 'Closing soon', tone: 'warn' }
  return { label: 'Registration open', tone: 'accent' }
}
