import { isVisibleToMember } from '../tasks/tasks.jsx'
import { allClubs, getClub } from '../../data/sampleData.js'
import { getDataset } from '../../data/clubDatasets.js'

// ONE shape for everything on the calendar, whatever it came from:
// { id, title, start, end, allDay, category, calendarId, clubId, kind, sourceId, description, location, href, editable, extra }
// category: college | club | meeting | deadline | task      kind: event | meeting | deadline | task
export const CATEGORIES = {
  college: { label: 'College events' },
  club: { label: 'Club events' },
  meeting: { label: 'Meetings' },
  deadline: { label: 'Deadlines' },
  task: { label: 'Tasks' },
}

export const CATEGORY_COLORS = { college: '#6F8FC5', club: '#8F82C4', meeting: '#5E9B88', deadline: '#B77A8C', task: '#7C8CA3' }

// ---- dates (weeks start on Monday) ----
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const startOfWeek = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7))
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1)
export const isSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
export const minutesOfDay = (d) => d.getHours() * 60 + d.getMinutes()
export const toDateInput = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const toTimeInput = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
export const fromInputs = (date, time) => { const [y, m, d] = date.split('-').map(Number); const [h, mi] = (time || '00:00').split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
export const monthGrid = (anchor) => {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const start = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

// An item touches a day if it starts before the day ends and ends after the day starts.
export const itemOnDay = (item, day) => {
  const s = startOfDay(day), e = addDays(s, 1)
  return item.start < e && (item.end > s || isSameDay(item.start, day))
}
export const itemsOnDay = (items, day) => items.filter((i) => itemOnDay(i, day)).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start)

// ---- recurring meetings: weekly repeats are expanded for display (12 occurrences) ----
function occurrences(entry) {
  const length = entry.end ? entry.end - entry.date : 3600000
  const count = entry.repeat === 'weekly' ? 12 : 1
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(entry.date, i * 7)
    return { start, end: new Date(start.getTime() + length), occurrence: i }
  })
}

// ---- build every calendar item the current person is allowed to see ----
// scope: club ids to include. Club isolation: private items (meetings, deadlines, tasks, drafts, members-only events)
// are only built for clubs the person belongs to; everyone else only gets published public events.
export function buildCalendarItems({ scope, events, clubState, user, roleIn, registeredIds }) {
  const items = []
  scope.forEach((clubId) => {
    const club = getClub(clubId)
    if (!club) return
    const role = roleIn(clubId)
    const isLead = role === 'lead'
    events.filter((e) => e.clubId === clubId).forEach((e) => {
      if (!(e.published ? !e.membersOnly || role : isLead)) return
      const registered = registeredIds.has(e.id)
      items.push({
        id: `event-${e.id}`, kind: 'event', sourceId: e.id, title: e.title, start: e.start, end: new Date(e.start.getTime() + (e.hours || 1) * 3600000),
        allDay: Boolean(e.allDay), category: e.membersOnly || !e.published ? 'club' : 'college', calendarId: registered ? 'registered' : clubId, clubId,
        description: e.description, location: e.venue, href: `/events/${e.id}`, editable: isLead,
        extra: { draft: !e.published, membersOnly: e.membersOnly, capacity: e.capacity, registeredCount: e.registeredCount, registered, eventCategory: e.category, hours: e.hours || 1 },
      })
    })
    const state = clubState[clubId]
    const dataset = getDataset(clubId)
    if (!role || !state || !dataset) return
    const me = dataset.members.find((m) => m.userId === user?.id)
    ;(state.meetings || []).forEach((m) => {
      if (m.status === 'cancelled') return
      // A meeting for certain departments is only shown to that department (and to leads).
      if (m.participants && m.participants !== 'all' && !isLead && !m.participants.includes(me?.department)) return
      const deadline = m.kind === 'deadline'
      occurrences(m).forEach((o) => items.push({
        id: `${deadline ? 'deadline' : 'meeting'}-${m.id}-${o.occurrence}`, kind: deadline ? 'deadline' : 'meeting', sourceId: m.id,
        title: m.title, start: o.start, end: deadline || m.allDay ? o.start : o.end, allDay: Boolean(m.allDay || deadline),
        category: deadline ? 'deadline' : 'meeting', calendarId: clubId, clubId, description: m.description || '', location: m.location || '',
        editable: isLead, extra: { repeat: m.repeat || 'none', occurrence: o.occurrence },
      }))
    })
    state.tasks.filter((t) => !t.done && t.due && (isLead || isVisibleToMember(t, me?.id, me?.department))).forEach((t) => {
      const mine = me && t.assigneeId === me.id
      items.push({
        id: `task-${t.id}`, kind: 'task', sourceId: t.id, title: t.title, start: startOfDay(t.due), end: startOfDay(t.due), allDay: true,
        category: 'task', calendarId: mine ? 'mytasks' : clubId, clubId, description: `${t.assigneeId ? dataset.members.find((m) => m.id === t.assigneeId)?.name : `${t.department} department`} · ${t.priority} priority`,
        location: '', href: `/club/${clubId}/tasks`, editable: false, extra: { status: t.status },
      })
    })
  })
  return items
}

// ---- side-by-side layout for overlapping timed items in one day ----
export function layoutDay(timed) {
  const sorted = [...timed].sort((a, b) => a.start - b.start || b.end - a.end)
  const out = []
  let cluster = []
  let clusterEnd = 0
  const flush = () => {
    const columns = []
    cluster.forEach((it) => {
      let col = columns.findIndex((end) => end <= it.start)
      if (col === -1) { col = columns.length; columns.push(it.end) } else columns[col] = it.end
      it.col = col
    })
    cluster.forEach((it) => out.push({ item: it.item, col: it.col, cols: columns.length, start: it.start, end: it.end }))
    cluster = []
  }
  sorted.forEach((item) => {
    const entry = { item, start: item.start.getTime(), end: Math.max(item.end.getTime(), item.start.getTime() + 30 * 60000) }
    if (cluster.length && entry.start >= clusterEnd) { flush(); clusterEnd = 0 }
    cluster.push(entry)
    clusterEnd = Math.max(clusterEnd, entry.end)
  })
  if (cluster.length) flush()
  return out
}

export const calendarListFor = (scope, signedIn) => ({
  mine: signedIn ? [{ id: 'registered', label: 'Registered events' }, { id: 'mytasks', label: 'My tasks' }] : [],
  clubs: scope.map((id) => ({ id, label: getClub(id).name, color: getClub(id).tone })),
})
export const allClubIds = allClubs.map((c) => c.id)
