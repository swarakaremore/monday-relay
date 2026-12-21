// All dashboard numbers are calculated from records here. Nothing is typed in by hand.
const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100))

export function computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }) {
  const presentByMember = new Map()
  const presentBySession = new Map()
  const presentKeys = new Set() // "memberId|sessionId" for every present record
  attendanceRecords.forEach((r) => {
    presentKeys.add(`${r.memberId}|${r.sessionId}`)
    presentByMember.set(r.memberId, (presentByMember.get(r.memberId) || 0) + 1)
    presentBySession.set(r.sessionId, (presentBySession.get(r.sessionId) || 0) + 1)
  })

  const memberStats = members.map((member) => {
    const present = presentByMember.get(member.id) || 0
    // One entry per meeting, oldest first: true if the member was present.
    const record = sessions.map((session) => presentKeys.has(`${member.id}|${session.id}`))
    return { member, present, total: sessions.length, percent: percent(present, sessions.length), record }
  })

  const defaulters = memberStats.filter((s) => s.percent < threshold).sort((a, b) => a.percent - b.percent)

  const sessionStats = sessions.map((session) => {
    const present = presentBySession.get(session.id) || 0
    return { id: session.id, date: session.date, present, total: members.length, percent: percent(present, members.length) }
  })

  const trend = sessions.map((session) => ({
    label: session.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    value: percent(presentBySession.get(session.id) || 0, members.length),
  }))

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0)
  const isOverdue = (t) => !t.done && t.due < startOfToday
  const completed = tasks.filter((t) => t.done).length
  const overdue = tasks.filter(isOverdue).length
  const pending = tasks.length - completed - overdue // not done and not yet due

  const byDepartment = departments.map((name) => {
    const deptTasks = tasks.filter((t) => t.department === name)
    const deptMembers = memberStats.filter((s) => s.member.department === name)
    return {
      name,
      tasksDone: deptTasks.filter((t) => t.done).length,
      tasksTotal: deptTasks.length,
      attendance: percent(deptMembers.reduce((sum, s) => sum + s.present, 0), deptMembers.length * sessions.length),
    }
  })

  return {
    totalMembers: members.length,
    activeMembers: members.filter((m) => m.status === 'Active').length,
    overallAttendance: percent(attendanceRecords.length, members.length * sessions.length),
    memberStats,
    defaulters,
    sessionStats,
    presentTotal: attendanceRecords.length,
    absentTotal: members.length * sessions.length - attendanceRecords.length,
    trend,
    tasks: { total: tasks.length, completed, pending, overdue, completionRate: percent(completed, tasks.length) },
    byDepartment,
  }
}
