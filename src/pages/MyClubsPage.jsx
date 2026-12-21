import { Link } from 'react-router-dom'
import ClubCover from '../components/ClubCover.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import PageTabs from '../components/PageTabs.jsx'
import { clubsTabs } from '../components/clubsTabs.js'
import { getClub } from '../data/sampleData.js'
import { clubPath } from '../auth/navigation.js'
import { formatJoined } from './LeadMembersPage.jsx'
const roleLabel = { lead: 'Club Lead', member: 'Member' }

export default function MyClubsPage() {
  const { memberships } = useAuth()
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Clubs</h1>
        <p className="muted">One account, one login. Each club keeps its own workspace and your role in it.</p>
      </header>
      <PageTabs items={clubsTabs} />
      {memberships.length === 0 ? (
        <div className="empty"><p>You haven’t joined a club yet. Clubs invite their members.</p><Link to="/clubs" className="btn btn--primary">Discover clubs</Link></div>
      ) : (
        <div className="club-grid">
          {memberships.map((m) => {
            const club = getClub(m.clubId)
            return (
              <article key={m.clubId} className="event-card">
                <ClubCover club={club} />
                <div className="event-card__body">
                  <h3>{club.name}</h3>
                  <span className="pill pill--accent">{roleLabel[m.role]}{m.department ? ` · ${m.department}` : ''}</span>
                  <p className="muted">{club.description}</p>
                  {m.joined && <p className="muted">Joined {formatJoined(m.joined)}</p>}
                  <Link to={clubPath(m.clubId)} className="btn btn--primary">Open workspace</Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
