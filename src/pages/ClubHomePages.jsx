import { useMemo } from 'react'
import { computeClubAnalytics } from '../features/analytics/clubAnalytics.js'
import { isVisibleToMember, isOverdue } from '../features/tasks/tasks.jsx'
import { useClub } from '../features/clubs/ClubStore.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useCalendarItems } from '../features/calendar/useCalendarItems.js'
import CompactCalendar from '../features/dashboard/CompactCalendar.jsx'
import { ActionCentre, ActivityFeed, AgendaList, DashHeader, Deadlines, Panel, QuickActions, StatStrip } from '../features/dashboard/DashboardParts.jsx'
import ClubCover from '../components/ClubCover.jsx'
import { dueLabel, formatLongDate, formatTime } from '../utils/dates.js'

const daysFromToday = (date) => { const t = new Date(); t.setHours(0, 0, 0, 0); const d = new Date(date); d.setHours(0, 0, 0, 0); return Math.round((d - t) / 86400000) }
const greeting = (name) => { const h = new Date().getHours(); return `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${name.split(' ')[0]}.` }

// Events and meetings that are still ahead, merged and in date order.
function upcoming({ events, meetings, base, isLead }) {
  const now = new Date()
  return [
    ...events.filter((e) => e.start >= now && (isLead || e.published)).map((e) => ({ id: `e-${e.id}`, title: e.title, date: e.start, kind: e.published ? 'Event' : 'Draft', href: `/events/${e.id}` })),
    ...meetings.filter((m) => m.date >= now).map((m) => ({ id: `m-${m.id}`, title: m.title, date: m.date, kind: 'Meeting', href: `${base}/calendar` })),
  ].sort((a, b) => a.date - b.date)
}

// Next deadlines from the same items the calendar uses, so the two always agree.
function deadlineRows(items) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  return items.filter((i) => (i.kind === 'task' || i.kind === 'deadline') && i.start >= today)
    .sort((a, b) => a.start - b.start).slice(0, 4)
    .map((i) => ({ id: i.id, title: i.title, who: i.kind === 'deadline' ? 'Club deadline' : i.description.split(' · ')[0], when: dueLabel(i.start).replace('Due ', ''), late: false }))
}

// LEAD: what needs the lead first, then the schedule. Every item links to where it is handled.
export function LeadHome() {
  const { user } = useAuth()
  const { clubId, club, base, members, departments, sessions, attendanceRecords, tasks, events, meetings, activity, threshold, myMember } = useClub()
  const scope = useMemo(() => [clubId], [clubId])
  const calendarItems = useCalendarItems(scope)
  const a = useMemo(() => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }), [members, departments, sessions, attendanceRecords, tasks, threshold])
  const name = (id) => members.find((m) => m.id === id)?.name

  const items = []
  tasks.filter(isOverdue).forEach((t) => {
    const late = -daysFromToday(t.due)
    items.push({ id: `o-${t.id}`, severity: 'high', icon: 'tasks', title: t.title, detail: `${t.assigneeId ? name(t.assigneeId) : `${t.department} department`} · overdue by ${late} day${late === 1 ? '' : 's'}`, order: -late, action: { label: 'Review', to: `${base}/tasks` } })
  })
  events.filter((e) => !e.published && e.start >= new Date()).forEach((e) => {
    items.push({ id: `d-${e.id}`, severity: 'medium', icon: 'events', title: `${e.title} awaiting publication`, detail: `Draft · ${formatLongDate(e.start)}, ${formatTime(e.start)}`, label: 'Draft', order: e.start.getTime() / 1e9, action: { label: 'Review', to: `${base}/events` } })
  })
  const low = a.defaulters.filter(({ member }) => member.id !== myMember?.id)
  if (low.length) items.push({ id: 'low', severity: 'review', icon: 'attendance', title: `${low.length} member${low.length === 1 ? '' : 's'} below ${threshold}% attendance`, detail: low.slice(0, 3).map(({ member }) => member.name).join(', ') + (low.length > 3 ? ` and ${low.length - 3} more` : ''), action: { label: 'Review', to: `${base}/attendance` } })

  const overdueCount = tasks.filter(isOverdue).length
  const open = tasks.filter((t) => !t.done).length
  return (
    <div className="page dash">
      <ClubCover club={club} />
      <DashHeader club={club} base={base} role="Lead" greeting={greeting(user.name)}
        summary={items.length ? `${items.length} item${items.length === 1 ? '' : 's'} need${items.length === 1 ? 's' : ''} your attention.` : 'Everything is on track.'} />
      <StatStrip stats={[
        { label: 'Members', value: a.totalMembers, note: `${a.activeMembers} active` },
        { label: 'Attendance', value: `${a.overallAttendance}%`, note: `${sessions.length} meetings` },
        { label: 'Tasks done', value: `${a.tasks.completionRate}%`, note: `${open} open` },
        { label: 'Overdue', value: overdueCount, note: overdueCount ? 'need follow-up' : 'none', tone: overdueCount ? 'high' : null },
      ]} />
      <div className="dash__grid">
        <div className="dash__main">
          <ActionCentre items={items} limit={5} moreTo={`${base}/tasks`} empty="No overdue tasks, drafts or attendance issues." />
          <AgendaList base={base} items={upcoming({ events, meetings, base, isLead: true })} />
          <ActivityFeed activity={activity} />
        </div>
        <div className="dash__side">
          <Panel title="Calendar"><CompactCalendar items={calendarItems} base={base} /></Panel>
          <Deadlines base={base} rows={deadlineRows(calendarItems)} />
          <QuickActions actions={[
            { label: 'New task', to: `${base}/tasks`, icon: 'tasks' },
            { label: 'Create event or meeting', to: `${base}/calendar`, icon: 'events' },
            { label: 'Invite a member', to: `${base}/members`, icon: 'clubs' },
            { label: 'Mark attendance', to: `${base}/attendance`, icon: 'attendance' },
          ]} />
        </div>
      </div>
    </div>
  )
}

// MEMBER: the same layout, with what concerns this person: their tasks, their attendance, the club's schedule.
export function MemberHome() {
  const { user } = useAuth()
  const { clubId, club, base, myMember, members, departments, sessions, attendanceRecords, tasks, events, meetings, activity, threshold, setTaskStatus } = useClub()
  const scope = useMemo(() => [clubId], [clubId])
  const calendarItems = useCalendarItems(scope)
  const mine = tasks.filter((t) => isVisibleToMember(t, myMember?.id, myMember?.department))
  const open = mine.filter((t) => !t.done)
  const stat = useMemo(
    () => computeClubAnalytics({ members, departments, sessions, attendanceRecords, tasks, threshold }).memberStats.find((s) => s.member.id === myMember?.id),
    [members, departments, sessions, attendanceRecords, tasks, threshold, myMember],
  )
  const act = (t) => (t.assigneeId ? { label: 'Mark done', onClick: () => setTaskStatus(t.id, 'done') } : { label: 'View', to: `${base}/tasks` })

  const items = []
  open.filter(isOverdue).forEach((t) => {
    const late = -daysFromToday(t.due)
    items.push({ id: `o-${t.id}`, severity: 'high', icon: 'tasks', title: t.title, detail: `Overdue by ${late} day${late === 1 ? '' : 's'}`, order: -late, action: act(t) })
  })
  open.filter((t) => !isOverdue(t) && daysFromToday(t.due) <= 3).forEach((t) => {
    items.push({ id: `s-${t.id}`, severity: 'review', icon: 'tasks', title: t.title, detail: `${dueLabel(t.due)} · ${formatLongDate(t.due)}`, label: 'Due soon', order: daysFromToday(t.due), action: act(t) })
  })
  if (stat && stat.percent < threshold) items.push({ id: 'att', severity: 'medium', icon: 'attendance', title: `Attendance is ${stat.percent}%, below the club’s ${threshold}%`, detail: `${stat.present} of ${stat.total} meetings attended`, label: 'Review', action: { label: 'See details', to: `${base}/attendance` } })

  const next = upcoming({ events, meetings, base, isLead: false })[0]
  const overdueCount = open.filter(isOverdue).length
  return (
    <div className="page dash">
      <ClubCover club={club} />
      <DashHeader club={club} base={base} role={`Member${myMember ? ` · ${myMember.department}` : ''}`} greeting={greeting(user.name)}
        summary={items.length ? `${items.length} thing${items.length === 1 ? '' : 's'} to look at.` : 'You’re all caught up.'} />
      <StatStrip stats={[
        { label: 'Open tasks', value: open.length, note: `${mine.length - open.length} done` },
        { label: 'Overdue', value: overdueCount, note: overdueCount ? 'finish these first' : 'none', tone: overdueCount ? 'high' : null },
        { label: 'My attendance', value: stat ? `${stat.percent}%` : '–', note: stat ? `${stat.present} of ${stat.total} meetings` : '' },
        { label: 'Next up', value: next ? next.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '–', note: next ? next.title : 'Nothing scheduled' },
      ]} />
      <div className="dash__grid">
        <div className="dash__main">
          <ActionCentre items={items} limit={5} moreTo={`${base}/tasks`} empty="No overdue or upcoming tasks, and your attendance is on track." />
          <AgendaList base={base} items={upcoming({ events, meetings, base, isLead: false })} />
          <ActivityFeed activity={activity} />
        </div>
        <div className="dash__side">
          <Panel title="Calendar"><CompactCalendar items={calendarItems} base={base} /></Panel>
          <Deadlines base={base} rows={deadlineRows(calendarItems)} />
          <QuickActions actions={[
            { label: 'My tasks', to: `${base}/tasks`, icon: 'tasks' },
            { label: 'Club calendar', to: `${base}/calendar`, icon: 'events' },
            { label: 'Resources', to: `${base}/resources`, icon: 'resources' },
            { label: 'My attendance', to: `${base}/attendance`, icon: 'attendance' },
          ]} />
        </div>
      </div>
    </div>
  )
}
