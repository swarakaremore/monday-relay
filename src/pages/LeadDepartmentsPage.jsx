import { useMemo } from 'react'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { useThreshold } from '../features/attendance/threshold.jsx'
import PeopleTabs from '../components/PeopleTabs.jsx'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'

export default function LeadDepartmentsPage() {
  const { threshold } = useThreshold()
  const { tasks, members, departments, sessions, attendanceRecords } = useLeadData()
  const analytics = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }),
    [members, departments, sessions, attendanceRecords, tasks, threshold],
  )

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">People</h1>
        <p className="muted">Each department has a lead who manages its own tasks and members.</p>
      </header>
      <PeopleTabs />
      <div className="data-table-wrap">
        <table className="data-table">
          <thead><tr><th>Department</th><th>Department lead</th><th>Members</th><th>Tasks done</th><th>Attendance</th></tr></thead>
          <tbody>
            {analytics.byDepartment.map((d) => {
              const people = members.filter((m) => m.department === d.name)
              return (
                <tr key={d.name}>
                  <th scope="row">{d.name}</th>
                  <td>{people[0].name}</td>
                  <td>{people.length} ({people.filter((m) => m.status === 'Active').length} active)</td>
                  <td>{d.tasksDone} of {d.tasksTotal}</td>
                  <td><span className={`pill ${d.attendance < threshold ? 'pill--warn' : 'pill--success'}`}>{d.attendance}%</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">Assigning and changing department leads is added with real accounts in the next phase.</p>
    </div>
  )
}
