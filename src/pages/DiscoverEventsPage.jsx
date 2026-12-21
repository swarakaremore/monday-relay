import { useState } from 'react'
import EventCard from '../components/EventCard.jsx'
import PageTabs from '../components/PageTabs.jsx'
import { allClubs, getClub } from '../data/sampleData.js'
import FeaturedEvents from '../features/events/FeaturedEvents.jsx'
import { useEventsStore } from '../features/clubs/ClubStore.jsx'
import { useRegistrations } from '../features/events/registrations.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

export const eventsTabs = (signedIn) => [{ to: '/events', label: 'Browse' }, { to: '/calendar', label: 'Calendar' }, ...(signedIn ? [{ to: '/registrations', label: 'My registrations' }] : [])]

// Group by when the event happens, so the next thing to do is always at the top.
function groupOf(date, now) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.floor((date - startOfToday) / 86400000)
  if (days < 7) return 'This week'
  if (days < 14) return 'Next week'
  return 'Later'
}

// College-wide event discovery. Public: works without signing in.
export default function DiscoverEventsPage() {
  const { events } = useEventsStore()
  const { ids } = useRegistrations()
  const { isSignedIn, isMemberOf } = useAuth()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [club, setClub] = useState('all')
  const now = new Date()
  // Only published, upcoming events. Members-only events are hidden from everyone but that club's members.
  const open = events.filter((e) => e.published && e.start >= now && (!e.membersOnly || isMemberOf(e.clubId)))
  const categories = ['All', ...new Set(open.map((e) => e.category))]
  const clubsWithEvents = allClubs.filter((c) => open.some((e) => e.clubId === c.id))
  const text = query.trim().toLowerCase()
  const results = open
    .filter((e) => category === 'All' || e.category === category)
    .filter((e) => club === 'all' || e.clubId === club)
    .filter((e) => !text || [e.title, e.venue, getClub(e.clubId).name, e.category].some((v) => v.toLowerCase().includes(text)))
    .sort((a, b) => a.start - b.start)
  const groups = ['This week', 'Next week', 'Later'].map((name) => [name, results.filter((e) => groupOf(e.start, now) === name)]).filter(([, list]) => list.length)
  const featured = open.filter((e) => !e.membersOnly).slice().sort((a, b) => a.start - b.start).slice(0, 6)
  const clear = () => { setQuery(''); setCategory('All'); setClub('all') }
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Events</h1>
        <p className="muted">Public events from clubs across campus.{isSignedIn && ids.size > 0 ? ` You’re registered for ${ids.size}.` : ''}</p>
      </header>
      <PageTabs items={eventsTabs(isSignedIn)} />
      <div className="filters">
        <input type="search" className="filters__search" placeholder="Search events, clubs or venues" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search events" />
        <select value={club} onChange={(e) => setClub(e.target.value)} aria-label="Club">
          <option value="all">All clubs</option>
          {clubsWithEvents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="chips" role="group" aria-label="Category">
        {categories.map((c) => <button key={c} className={`chip ${c === category ? 'is-active' : ''}`} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>)}
      </div>
      {/* Featured: public, published, upcoming events only (never drafts or members-only). Hidden while searching or filtering. */}
      {!text && category === 'All' && club === 'all' && <FeaturedEvents events={featured} />}
      {groups.length === 0 ? (
        <div className="empty"><p>No events match your search.</p><button className="btn btn--ghost" onClick={clear}>Clear filters</button></div>
      ) : groups.map(([name, list]) => (
        <section key={name} className="grid-group">
          <h2 className="group-head">{name} <span>{list.length} event{list.length === 1 ? '' : 's'}</span></h2>
          <div className="event-grid event-grid--wide">{list.map((e) => <EventCard key={e.id} event={e} />)}</div>
        </section>
      ))}
    </div>
  )
}
