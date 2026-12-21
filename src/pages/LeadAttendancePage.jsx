import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import LineChart from '../components/charts/LineChart.jsx'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { useThreshold } from '../features/attendance/threshold.jsx'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'

const shortDate = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function LeadAttendancePage() {
  const { threshold, setThreshold } = useThreshold()
  const { members, departments, sessions, attendanceRecords, tasks: clubTasks, base } = useLeadData()
  const [view, setView] = useState('all')
  const [department, setDepartment] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('lowest')

  const a = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks: clubTasks, threshold }),
    [threshold, members, departments, sessions, attendanceRecords, clubTasks],
  )

  const changeThreshold = (value) => {
    const number = Math.round(Number(value))
    setThreshold(Number.isNaN(number) ? 0 : Math.min(100, Math.max(0, number)))
  }

  const text = query.trim().toLowerCase()
  const rows = a.memberStats
    .filter((s) => view === 'all' || s.percent < threshold)
    .filter((s) => department === 'all' || s.member.department === department)
    .filter((s) => !text || s.member.name.toLowerCase().includes(text))
    .sort((x, y) => (sort === 'name' ? x.member.name.localeCompare(y.member.name) : sort === 'lowest' ? x.percent - y.percent : y.percent - x.percent))

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Attendance</h1>
        <p className="muted">Participation records and analytics. To schedule meetings or start a check-in, use Meetings.</p>
      </header>

      <div className="panel qr-panel">
        <div>
          <strong>Taking attendance</strong>
          <p className="muted">Attendance is taken per meeting. Open a meeting and choose Start attendance to show its time-limited QR code. Records appear here once the session closes.</p>
        </div>
        <Link to={`${base}/meetings`} className="btn btn--primary">Go to Meetings</Link>
      </div>

      <dl className="stats stats--4">
        <div><dt>Overall attendance</dt><dd>{a.overallAttendance}%</dd><small>{sessions.length} meetings held</small></div>
        <div><dt>Present records</dt><dd>{a.presentTotal}</dd><small>Across all meetings</small></div>
        <div><dt>Absent records</dt><dd>{a.absentTotal}</dd><small>{a.totalMembers} members × {sessions.length} meetings</small></div>
        <div><dt>Defaulters</dt><dd className={a.defaulters.length ? 'text-warn' : ''}>{a.defaulters.length}</dd><small>Below {threshold}%</small></div>
      </dl>

      <div className="lead-grid lead-grid--wide">
        <section className="panel">
          <div className="section-head"><h2>Attendance trend</h2></div>
          <LineChart data={a.trend} threshold={threshold} thresholdLabel={`${threshold}% threshold`}
            ariaLabel="Attendance percentage for each club meeting" />
        </section>
        <section className="panel">
          <div className="section-head"><h2>Defaulter threshold</h2></div>
          <label className="field">
            <span>Members below this attendance are defaulters</span>
            <div className="threshold">
              <input type="range" min="0" max="100" step="5" value={threshold} onChange={(e) => changeThreshold(e.target.value)} aria-label="Defaulter threshold percentage" />
              <input type="number" min="0" max="100" value={threshold} onChange={(e) => changeThreshold(e.target.value)} aria-label="Threshold percentage" />
              <span>%</span>
            </div>
          </label>
          <p className="muted lead-note">{a.defaulters.length} of {a.totalMembers} members are below {threshold}%.</p>
        </section>
      </div>

      <section>
        <div className="section-head"><h2>Members</h2></div>
        <div className="filters">
          <input type="search" className="filters__search" placeholder="Search members" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search members" />
          <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department">
            <option value="all">All departments</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="lowest">Lowest attendance first</option>
            <option value="highest">Highest attendance first</option>
            <option value="name">Name</option>
          </select>
        </div>
        <div className="chips chips--inline" role="group" aria-label="Show" style={{ margin: 'var(--space-4) 0' }}>
          <button className={`chip ${view === 'all' ? 'is-active' : ''}`} aria-pressed={view === 'all'} onClick={() => setView('all')}>All members ({a.totalMembers})</button>
          <button className={`chip ${view === 'defaulters' ? 'is-active' : ''}`} aria-pressed={view === 'defaulters'} onClick={() => setView('defaulters')}>Defaulters ({a.defaulters.length})</button>
        </div>

        {rows.length === 0 ? <div className="empty"><p>No members match.</p></div> : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Member</th><th>Department</th><th>Attendance</th><th>Meetings attended</th><th>Record</th><th>Status</th></tr>
              </thead>
              <tbody>
                {rows.map(({ member, percent, present, total, record }) => {
                  const defaulter = percent < threshold
                  return (
                    <tr key={member.id}>
                      <th scope="row">{member.name}</th>
                      <td>{member.department}</td>
                      <td>
                        <div className="pct">
                          <span>{percent}%</span>
                          <div className={`progress ${defaulter ? 'progress--warn' : ''}`}><span style={{ width: `${percent}%` }} /></div>
                        </div>
                      </td>
                      <td>{present} of {total}</td>
                      <td>
                        <span className="record" role="img" aria-label={`Present at ${present} of ${total} meetings`}>
                          {record.map((wasPresent, i) => (
                            <i key={sessions[i].id} className={wasPresent ? 'rec rec--yes' : 'rec rec--no'} title={`${shortDate(sessions[i].date)}: ${wasPresent ? 'Present' : 'Absent'}`} />
                          ))}
                        </span>
                      </td>
                      <td><span className={`pill ${defaulter ? 'pill--warn' : 'pill--success'}`}>{defaulter ? 'Defaulter' : 'Good standing'}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted lead-note">Record squares run from the oldest meeting to the newest. Filled means present.</p>
      </section>

      <section>
        <div className="section-head"><h2>Meeting-wise report</h2></div>
        <ul className="rows">
          {[...a.sessionStats].reverse().map((st) => {
            const session = sessions.find((x) => x.id === st.id)
            const body = <><div className="row__main"><strong>{session?.title || 'Club meeting'}</strong><small>{st.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>
              <span className="muted">{st.present} present · {st.total - st.present} absent</span>
              <span className={`pill ${st.percent < threshold ? 'pill--warn' : 'pill--success'}`}>{st.percent}%</span></>
            return <li key={st.id} className="row">{session?.meetingId ? <Link to={`${base}/meetings/${session.meetingId}`} className="row" style={{ border: 0, padding: 0, width: '100%', textDecoration: 'none', color: 'inherit' }}>{body}</Link> : body}</li>
          })}
        </ul>
      </section>
    </div>
  )
}
