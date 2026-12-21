import { attendanceState } from '../clubs/ClubStore.jsx'

// 'upcoming' | 'completed' | 'cancelled'. A scheduled meeting is completed once its time has passed (an hour after it starts),
// or once its attendance has been closed.
export function meetingStatus(m, now = new Date()) {
  if (m.status === 'cancelled') return 'cancelled'
  if (attendanceState(m, now) === 'closed' || m.date.getTime() + 3600000 < now.getTime()) return 'completed'
  return 'upcoming'
}

// Does this meeting concern this person? Leads see all; members see 'all' meetings and their department's.
export const isForMember = (m, isLead, member) => isLead || m.participants === 'all' || (member && m.participants.includes(member.department))

// Who should hear about a meeting: its participants with sign-in accounts, other than the person acting.
export const recipients = (m, members, exceptUserId) => members.filter((x) => x.userId && x.userId !== exceptUserId && (m.participants === 'all' || m.participants.includes(x.department))).map((x) => x.userId)
