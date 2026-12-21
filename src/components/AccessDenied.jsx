import { Link } from 'react-router-dom'
const copy = {
  club: ['You don’t have access to this club workspace', 'Club workspaces are private to the club’s members. You can still browse public events and the club’s public profile.'],
  lead: ['This page is for club leads', 'Your role in this club doesn’t include this. Ask a club lead if you need something changed.'],
  admin: ['This area is for platform admins', 'Your account doesn’t have platform admin access.'],
}
export default function AccessDenied({ reason = 'club' }) {
  const [title, text] = copy[reason]
  return (
    <div className="page access">
      <h1 className="page__title">{title}</h1>
      <p className="muted">{text}</p>
      <div className="form-actions">
        <Link to="/events" className="btn btn--primary">Back to Events</Link>
        <Link to="/clubs" className="btn btn--ghost">Discover clubs</Link>
      </div>
    </div>
  )
}
