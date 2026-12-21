import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { useThreshold } from '../features/attendance/threshold.jsx'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'
import { isOverdue } from '../features/tasks/tasks.jsx'
import { formatJoined } from './LeadMembersPage.jsx'
import { dueLabel } from '../utils/dates.js'

export default function LeadMemberProfilePage() {
  const { memberId } = useParams()
  const { threshold } = useThreshold()
  const { tasks, members, departments, sessions, attendanceRecords, base } = useLeadData()
  const stat = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }).memberStats.find((s) => s.member.id === memberId),
    [memberId, members, departments, sessions, attendanceRecords, tasks, threshold],
  )

  if (!stat) {
    return (
      <div className="page">
        <h1 className="page__title">Member not found</h1>
        <Link to={`${base}/members`} className="btn btn--ghost" style={{ justifySelf: 'start' }}>Back to members</Link>
      </div>
    )
  }
  const { member, percent, present, total, record } = stat
  const initials = member.name.split(' ').map((p) => p[0]).join('')
  const mine = tasks.filter((t) => t.assigneeId === member.id)

  return (
    <div className="page">
      <Link to={`${base}/members`} className="back-link">‹ All members</Link>
      <header className="profile-head">
        <span className="avatar avatar--lg">{initials}</span>
        <div>
          <h1 className="page__title">{member.name}</h1>
          <p className="muted">{member.department} department · Joined {formatJoined(member.joined)}</p>
        </div>
        <span className={`pill ${member.status === 'Active' ? 'pill--success' : ''}`}>{member.status}</span>
        <span className={`pill ${percent < threshold ? 'pill--warn' : 'pill--success'}`}>{percent < threshold ? 'Defaulter' : 'Good standing'}</span>
      </header>

      <dl className="stats">
        <div><dt>Attendance</dt><dd>{percent}%</dd><small>{present} of {total} meetings</small></div>
        <div><dt>Tasks assigned</dt><dd>{mine.length}</dd><small>{mine.filter((t) => t.done).length} completed</small></div>
        <div><dt>Overdue tasks</dt><dd className={mine.some(isOverdue) ? 'text-warn' : ''}>{mine.filter(isOverdue).length}</dd></div>
      </dl>

      <div className="overview">
        <section>
          <div className="section-head"><h2>Meeting attendance</h2></div>
          <ul className="rows">
            {sessions.map((s, i) => (
              <li key={s.id} className="row">
                <div className="row__main"><strong>Club meeting</strong><small>{s.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>
                <span className={`pill ${record[i] ? 'pill--success' : 'pill--warn'}`}>{record[i] ? 'Present' : 'Absent'}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="section-head"><h2>Assigned tasks</h2></div>
          {mine.length === 0 ? <p className="muted">No tasks assigned to this member.</p> : (
            <ul className="tasklist">
              {mine.map((t) => (
                <li key={t.id}><span>{t.title}<small>{t.done ? 'Completed' : dueLabel(t.due)}</small></span>
                  {isOverdue(t) && <span className="pill pill--danger">Overdue</span>}{t.done && <span className="pill pill--success">Done</span>}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
