import { createContext, useContext, useMemo, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'
import { initialNotifications } from '../../data/sampleData.js'

// Notifications belong to a person. In memory for now; created by real events with the backend.
const NotificationsContext = createContext(null)
const EMPTY = []

export function NotificationsProvider({ children }) {
  const { user } = useAuth()
  const [byUser, setByUser] = useState(initialNotifications)
  const items = (user && byUser[user.id]) || EMPTY
  const value = useMemo(() => {
    const update = (fn) => user && setByUser((prev) => ({ ...prev, [user.id]: fn(prev[user.id] || []) }))
    return {
      items, unreadCount: items.filter((n) => !n.read).length,
      markRead: (id) => update((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n))),
      // Tell specific people (by account id) about something, e.g. a meeting was scheduled for them.
      notify: (userIds, item) => setByUser((prev) => { const next = { ...prev }; userIds.forEach((id) => { next[id] = [{ id: `n-${Date.now()}-${id}`, type: 'meeting', read: false, time: new Date(), ...item }, ...(next[id] || [])] }); return next }),
      markAllRead: () => update((l) => l.map((n) => ({ ...n, read: true }))),
    }
  }, [items, user])
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}
export const useNotifications = () => useContext(NotificationsContext)
