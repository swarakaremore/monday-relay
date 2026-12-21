import { isVisibleToMember } from '../tasks/tasks.jsx'

// Builds the club calendar from the club's OWN data (callers pass only the current club's records).
//  - Leads see everything scheduled in the club, including draft events.
//  - Members see published events, their own deadlines and the club's meetings.
// Item types match the existing calendar component: 'event' | 'task' (deadline) | 'meeting'.
export function buildClubCalendarItems({ events, tasks, meetings, isLead, myMemberId, myDepartment, base = '' }) {
  const eventItems = events.filter((e) => isLead || e.published).map((e) => ({ id: `event-${e.id}`, title: e.title, date: e.start, type: 'event', href: `/events/${e.id}` }))
  const taskItems = tasks
    .filter((t) => !t.done && t.due && (isLead || isVisibleToMember(t, myMemberId, myDepartment)))
    .map((t) => ({ id: `task-${t.id}`, title: t.title, date: t.due, type: 'task', href: base && `${base}/tasks` }))
  const meetingItems = meetings.map((m) => ({ id: `meeting-${m.id}`, title: m.title, date: m.date, type: 'meeting', href: base && `${base}/calendar` }))
  return [...eventItems, ...taskItems, ...meetingItems]
}
