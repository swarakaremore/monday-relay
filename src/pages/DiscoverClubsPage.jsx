import { useState } from 'react'
import { Link } from 'react-router-dom'
import ClubCover from '../components/ClubCover.jsx'
import { allClubs } from '../data/sampleData.js'
import { useAuth } from '../auth/AuthContext.jsx'
import PageTabs from '../components/PageTabs.jsx'
import { clubsTabs } from '../components/clubsTabs.js'
const roleLabel = { lead: 'You’re a lead', member: 'You’re a member' }

export default function DiscoverClubsPage() {
  const { roleIn, isSignedIn } = useAuth()
  const [query, setQuery] = useState('')
  const text = query.trim().toLowerCase()
  const clubs = allClubs.filter((c) => !text || [c.name, c.description].some((v) => v.toLowerCase().includes(text)))
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Clubs</h1>
        <p className="muted">See what each club does. Joining is by invitation from the club’s lead.</p>
      </header>
      {isSignedIn && <PageTabs items={clubsTabs} />}
      <input type="search" className="filters__search" style={{ maxWidth: 420 }} placeholder="Search clubs" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search clubs" />
      {clubs.length === 0 ? <div className="empty"><p>No clubs match your search.</p></div> : (
        <div className="club-grid">
          {clubs.map((club) => {
            const role = roleIn(club.id)
            return (
              <Link key={club.id} to={`/clubs/${club.id}`} className="event-card">
                <ClubCover club={club} />
                <div className="event-card__body">
                  <h3>{club.name}</h3>
                  <p className="muted">{club.description}</p>
                  <span className={`pill ${role ? 'pill--accent' : ''}`}>{role ? roleLabel[role] : 'Invitation only'}</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
