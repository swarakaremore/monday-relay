import { useMemo } from 'react'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { useClub } from '../features/clubs/ClubStore.jsx'

// Your OWN attendance in this club. Public event registrations are not counted.
export default function MyAttendancePage() {
  const { clubProfile, myMember, members, departments, sessions, attendanceRecords, tasks, threshold } = useClub()
  const stat = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }).memberStats.find((s) => s.member.id === myMember?.id),
    [members, departments, sessions, attendanceRecords, tasks, threshold, myMember],
  )
  if (!stat) return <div className="page"><h1 className="page__title">Attendance</h1><p className="muted">No attendance records for you in this club yet.</p></div>
  const below = stat.percent < threshold
  return (
    <div className="page">
      <header className="page__head"><h1 className="page__title">Attendance</h1><p className="muted">Your attendance at {clubProfile.name} meetings and activities. Public events aren’t counted here.</p></header>
      <dl className="stats">
        <div><dt>Attendance</dt><dd>{stat.percent}%</dd><small>{stat.present} of {stat.total} meetings</small></div>
        <div><dt>Present</dt><dd>{stat.present}</dd></div>
        <div><dt>Absent</dt><dd>{stat.total - stat.present}</dd></div>
      </dl>
      <p className={`notice ${below ? '' : 'notice--ok'}`}>{below ? `You’re below the club’s ${threshold}% attendance requirement.` : `You meet the club’s ${threshold}% attendance requirement.`}</p>
      <ul className="rows">
        {sessions.map((s, i) => (
          <li key={s.id} className="row">
            <div className="row__main"><strong>{s.title || 'Club meeting'}</strong><small>{s.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>
            <span className={`pill ${stat.record[i] ? 'pill--success' : 'pill--warn'}`}>{stat.record[i] ? 'Present' : 'Absent'}</span>
          </li>
        ))}
      </ul>
      <p className="muted">You mark yourself present by scanning the QR code your lead shows at a meeting, while logged in. Upcoming meetings are on the Meetings page.</p>
    </div>
  )
}
