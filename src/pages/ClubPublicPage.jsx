import { Link, useParams } from 'react-router-dom'
import ClubCover from '../components/ClubCover.jsx'
import EventCard from '../components/EventCard.jsx'
import { getClub } from '../data/sampleData.js'
import { useEventsStore } from '../features/clubs/ClubStore.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { clubPath } from '../auth/navigation.js'
import { getDataset } from '../data/clubDatasets.js'

// A club's PUBLIC profile. Private club information lives in the workspace, never here.
export default function ClubPublicPage() {
  const { clubId } = useParams()
  const { events } = useEventsStore()
  const { roleIn, isMemberOf } = useAuth()
  const club = getClub(clubId)
  if (!club) {
    return (
      <div className="page"><h1 className="page__title">Club not found</h1>
        <Link to="/clubs" className="btn btn--ghost" style={{ justifySelf: 'start' }}>Back to clubs</Link></div>
    )
  }
  const now = new Date()
  const upcoming = events.filter((e) => e.clubId === club.id && e.published && e.start >= now && (!e.membersOnly || isMemberOf(club.id)))
  const role = roleIn(club.id)
  return (
    <div className="page">
      <Link to="/clubs" className="back-link">‹ All clubs</Link>
      <ClubCover club={club} tall />
      <header className="page__head">
        <h1 className="page__title">{club.name}</h1>
        <p className="muted">{club.description}</p>
        {role && getDataset(club.id)
          ? <Link to={clubPath(club.id)} className="btn btn--primary" style={{ justifySelf: 'start' }}>Open {role === 'lead' ? 'lead' : 'member'} workspace</Link>
          : <span className="pill" style={{ justifySelf: 'start' }}>Invitation only</span>}
      </header>
      <div className="overview">
        <div className="overview__main">
          <section><div className="section-head"><h2>About</h2></div><p className="detail__text">{club.about}</p></section>
          <section>
            <div className="section-head"><h2>Upcoming events</h2></div>
            {upcoming.length === 0 ? <p className="muted">No upcoming public events.</p> : <div className="event-grid">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>}
          </section>
        </div>
        <section className="panel">
          <div className="section-head"><h2>Club details</h2></div>
          <dl className="facts">
            <div><dt>Club lead</dt><dd>{club.lead}</dd></div><div><dt>Advisor</dt><dd>{club.advisor}</dd></div>
            <div><dt>Meets</dt><dd>{club.meets}</dd></div><div><dt>Founded</dt><dd>{club.founded}</dd></div>
            <div><dt>Members</dt><dd>{club.memberCount}</dd></div>
          </dl>
          {!role && <p className="muted lead-note">Membership is by invitation from the club’s lead.</p>}
        </section>
      </div>
    </div>
  )
}
