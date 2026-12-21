import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { useThreshold } from '../features/attendance/threshold.jsx'
import InvitationsSection from '../features/lead/InvitationsSection.jsx'
import PeopleTabs from '../components/PeopleTabs.jsx'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'

export const formatJoined = (d) => d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

export default function LeadMembersPage() {
  const { threshold } = useThreshold()
  const { tasks, members, departments, sessions, attendanceRecords, base } = useLeadData()
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('name')

  const stats = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }).memberStats,
    [members, departments, sessions, attendanceRecords, tasks, threshold],
  )
  const taskCount = (id) => {
    const mine = tasks.filter((t) => t.assigneeId === id)
    return { done: mine.filter((t) => t.done).length, total: mine.length }
  }

  const text = query.trim().toLowerCase()
  const rows = stats
    .filter((s) => department === 'all' || s.member.department === department)
    .filter((s) => status === 'all' || s.member.status === status)
    .filter((s) => !text || s.member.name.toLowerCase().includes(text))
    .sort((x, y) => sort === 'attendance' ? x.percent - y.percent : sort === 'joined' ? x.member.joined - y.member.joined : x.member.name.localeCompare(y.member.name))

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">People</h1>
        <p className="muted">Membership status (active or inactive) is separate from attendance.</p>
      </header>
      <PeopleTabs />

      <div className="filters">
        <input type="search" className="filters__search" placeholder="Search members" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search members" />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department">
          <option value="all">All departments</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Membership status">
          <option value="all">Any status</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="name">Sort: Name</option>
          <option value="attendance">Sort: Lowest attendance</option>
          <option value="joined">Sort: Longest member</option>
        </select>
      </div>

      {rows.length === 0 ? <div className="empty"><p>No members match.</p></div> : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Member</th><th>Department</th><th>Role</th><th>Membership</th><th>Joined</th><th>Attendance</th><th>Tasks done</th></tr></thead>
            <tbody>
              {rows.map(({ member, percent }) => {
                const t = taskCount(member.id)
                return (
                  <tr key={member.id}>
                    <th scope="row"><Link to={`${base}/members/${member.id}`} className="row__title">{member.name}</Link></th>
                    <td>{member.department}</td>
                    <td>{member.role}</td>
                    <td><span className={`pill ${member.status === 'Active' ? 'pill--success' : ''}`}>{member.status}</span></td>
                    <td>{formatJoined(member.joined)}</td>
                    <td><span className={`pill ${percent < threshold ? 'pill--warn' : 'pill--success'}`}>{percent}%</span></td>
                    <td>{t.total === 0 ? <span className="muted">None assigned</span> : `${t.done} of ${t.total}`}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">{rows.length} of {members.length} members shown.</p>
      <InvitationsSection />
    </div>
  )
}
