import { createContext, useContext, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { datasets, getDataset } from '../../data/clubDatasets.js'
import { initialEvents, getClub } from '../../data/sampleData.js'
import { clubPath } from '../../auth/navigation.js'

// Single source of truth for events (one list for the whole college) and for each club's tasks,
// invitations, resources, meetings, profile and threshold. In memory for now (resets on refresh).
// With the backend these become database queries, and the database enforces who may change what.
const StoreContext = createContext(null)
// A task moves To do > In progress > Done. `done` is kept in step with status for older code.
export const taskStatuses = [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']]
const withStatus = (tasks) => tasks.map((t, i) => ({ ...t, status: t.done ? 'done' : i % 4 === 0 ? 'doing' : 'todo' }))
// A meeting: where, what for and who it is for. status is 'scheduled' or 'cancelled'; "completed" is worked out
// (a scheduled meeting whose time has passed). participants is 'all' or a list of department names.
const withMeetingDefaults = (m) => (m.kind === 'deadline' ? m : { status: 'scheduled', location: '', agenda: '', participants: 'all', attendance: null, ...m })
const initialClubState = () => Object.fromEntries(Object.entries(datasets).map(([id, d]) => [id, {
  tasks: withStatus(d.tasks), invitations: d.invitations, resources: d.resources, meetings: d.meetings.map(withMeetingDefaults), profile: d.profile, threshold: d.threshold,
  sessions: d.sessions, attendanceRecords: d.attendanceRecords,
}]))

// Club branding, event images and who may edit them. Kept in this browser (localStorage) until the backend
// exists. Images are stored already cropped and compressed. With the backend they live in storage buckets.
const CONTENT_KEY = 'relay.content.v1'
const emptyContent = () => ({ clubs: {}, events: {}, permissions: [] })
const loadContent = () => { try { return { ...emptyContent(), ...JSON.parse(localStorage.getItem(CONTENT_KEY) || '{}') } } catch { return emptyContent() } }
const saveContent = (next) => { try { localStorage.setItem(CONTENT_KEY, JSON.stringify(next)); return { ok: true } } catch { return { ok: false, error: 'This browser’s storage is full. Try a smaller image.' } } }

export function ClubStoreProvider({ children }) {
  const [events, setEvents] = useState(initialEvents)
  const [clubState, setClubState] = useState(initialClubState)
  const [content, setContentState] = useState(loadContent)
  const stateRef = useRef({ clubState, content })
  stateRef.current = { clubState, content }
  // Apply a change to content and save it. Returns { ok, error } so the editor can show the real outcome.
  const changeContent = (fn) => {
    const next = fn(stateRef.current.content)
    const result = saveContent(next)
    if (result.ok) setContentState(next)
    return result
  }
  const value = useMemo(() => ({ events, setEvents, clubState, setClubState, content, changeContent, stateRef }), [events, clubState, content]) // eslint-disable-line react-hooks/exhaustive-deps
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useEventsStore() {
  const { events: base, setEvents, content } = useContext(StoreContext)
  // Uploaded covers and carousel thumbnails belong to one event each and are layered over the event record.
  const events = useMemo(() => base.map((e) => { const v = content.events[e.id]; return v ? { ...e, coverUpload: v.cover || null, thumbUpload: v.thumb || null } : e }), [base, content.events])
  const addEvent = (clubId, values) => setEvents((list) => [
    { hours: 2, images: [], cover: null, membersOnly: false, closingSoon: false, ...values, id: `ev-${Date.now()}`, clubId, published: false, registeredCount: 0 }, ...list,
  ])
  const updateEvent = (id, changes) => setEvents((list) => list.map((e) => (e.id === id ? { ...e, ...changes } : e)))
  const removeEvent = (id) => setEvents((list) => list.filter((e) => e.id !== id))
  return { events, addEvent, updateEvent, removeEvent }
}

// Everything about the club in the current URL (/club/:clubId/...), already limited to that club.
export function useClub() {
  const { clubId } = useParams()
  return useClubById(clubId)
}

// Club data and actions for ANY club id (the calendar needs several clubs at once).
// Meetings and deadline entries share one list; `meetings` and `deadlines` are filtered views of it.
export function useClubById(clubId) {
  const { user, roleIn } = useAuth()
  const { clubState, setClubState, content, stateRef } = useContext(StoreContext)
  const { events: allEvents, addEvent, updateEvent, removeEvent } = useEventsStore()
  const dataset = getDataset(clubId)
  const state = clubState[clubId]
  const patch = (change) => setClubState((s) => ({ ...s, [clubId]: { ...s[clubId], ...change(s[clubId]) } }))
  const role = roleIn(clubId)
  return {
    clubId, club: brandedClub(getClub(clubId), content.clubs[clubId]), base: clubPath(clubId), role, isLead: role === 'lead',
    myMember: dataset.members.find((m) => m.userId === user?.id) || null,
    members: dataset.members, departments: dataset.departments,
    // A meeting whose check-in is still open isn't counted yet, so nobody is marked absent while people are still arriving.
    sessions: state.sessions.filter((x) => !state.meetings.some((m) => m.attendance?.sessionId === x.id && attendanceState(m) === 'open')),
    allSessions: state.sessions,
    attendanceRecords: state.attendanceRecords, activity: dataset.activity,
    tasks: state.tasks, invitations: state.invitations, resources: state.resources,
    meetings: state.meetings.filter((m) => m.kind !== 'deadline'), deadlines: state.meetings.filter((m) => m.kind === 'deadline'), calendarEntries: state.meetings,
    clubProfile: state.profile, threshold: state.threshold,
    events: allEvents.filter((e) => e.clubId === clubId).sort((a, b) => a.start - b.start),
    setClubProfile: (profile) => patch(() => ({ profile })),
    setThreshold: (threshold) => patch(() => ({ threshold })),
    addTask: (task) => patch((s) => ({ tasks: [{ ...task, id: `t-${Date.now()}`, done: false, status: 'todo' }, ...s.tasks] })),
    setTaskStatus: (id, status) => patch((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, status, done: status === 'done' } : t)) })),
    toggleTask: (id) => patch((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, status: t.done ? 'todo' : 'done' } : t)) })),
    addEvent: (values) => addEvent(clubId, values),
    updateEvent,
    addInvitation: (inv) => patch((s) => {
      const sent = new Date()
      return { invitations: [{ ...inv, id: `i-${Date.now()}`, status: 'Pending', sent, expires: new Date(sent.getTime() + 7 * 86400000) }, ...s.invitations] }
    }),
    revokeInvitation: (id) => patch((s) => ({ invitations: s.invitations.map((i) => (i.id === id ? { ...i, status: 'Revoked' } : i)) })),
    addResource: (resource) => patch((s) => ({ resources: [{ folder: 'General', pinned: false, ...resource, id: `r-${Date.now()}`, by: user?.name || 'You', added: new Date() }, ...s.resources] })),
    setResources: (fn) => patch((s) => ({ resources: fn(s.resources) })),
    removeResource: (id) => patch((s) => ({ resources: s.resources.filter((r) => r.id !== id) })),
    addMeeting: (meeting) => patch((s) => ({ meetings: [...s.meetings, withMeetingDefaults({ kind: 'meeting', ...meeting, id: `mt-${Date.now()}-${s.meetings.length}` })] })),
    updateMeeting: (id, changes) => patch((s) => ({ meetings: s.meetings.map((m) => (m.id === id ? { ...m, ...changes } : m)) })),
    removeMeeting: (id) => patch((s) => ({ meetings: s.meetings.filter((m) => m.id !== id) })),
    removeEvent,
    // ---- meetings and their attendance (one session per meeting) ----
    cancelMeeting: (id, reason = '') => patch((s) => ({ meetings: s.meetings.map((m) => (m.id === id ? { ...m, status: 'cancelled', cancelReason: reason, attendance: m.attendance?.status === 'open' ? { ...m.attendance, status: 'closed' } : m.attendance } : m)) })),
    startAttendance: (id, minutes = 15) => {
      const meeting = stateRef.current.clubState[clubId].meetings.find((m) => m.id === id)
      const check = canStartAttendance(meeting)
      if (role !== 'lead') return { ok: false, error: 'Only a lead of this club can start attendance.' }
      if (!check.ok) return check
      const now = Date.now()
      const attendance = { sessionId: `s-${id}`, status: 'open', token: randomToken(), startedAt: new Date(now), expiresAt: new Date(now + minutes * 60000) }
      patch((s) => ({
        meetings: s.meetings.map((m) => (m.id === id ? { ...m, attendance } : m)),
        sessions: s.sessions.some((x) => x.id === attendance.sessionId) ? s.sessions : [...s.sessions, { id: attendance.sessionId, date: meeting.date, meetingId: id, title: meeting.title }],
      }))
      return { ok: true, attendance }
    },
    closeAttendance: (id) => patch((s) => ({ meetings: s.meetings.map((m) => (m.id === id && m.attendance ? { ...m, attendance: { ...m.attendance, status: 'closed' } } : m)) })),
    // Mark one member present, as a lead (for someone whose phone or login failed).
    markPresent: (id, memberId) => {
      if (role !== 'lead') return { ok: false, error: 'Only a lead can change attendance.' }
      patch((s) => {
        const m = s.meetings.find((x) => x.id === id)
        if (!m?.attendance || s.attendanceRecords.some((r) => r.sessionId === m.attendance.sessionId && r.memberId === memberId)) return {}
        return { attendanceRecords: [...s.attendanceRecords, { sessionId: m.attendance.sessionId, memberId, at: new Date(), by: 'lead' }] }
      })
      return { ok: true }
    },
  }
}

// What a member scanning the QR code triggers. Every check here is repeated by the database function check_in
// (supabase/migrations/…_meetings_content.sql) once the backend exists: this browser copy is a demo only.
export function useCheckIn() {
  const { user, roleIn } = useAuth()
  const { setClubState, stateRef } = useContext(StoreContext)
  return (clubId, meetingId, token) => {
    const s = stateRef.current.clubState[clubId]
    const dataset = getDataset(clubId)
    if (!user) return { ok: false, error: 'Log in to check in.' }
    if (!s || !dataset || !roleIn(clubId)) return { ok: false, error: 'You aren’t a member of this club.' }
    const meeting = s.meetings.find((m) => m.id === meetingId)
    const a = meeting?.attendance
    if (!meeting || !a || a.token !== token) return { ok: false, error: 'This check-in code isn’t valid.' }
    if (meeting.status === 'cancelled') return { ok: false, error: 'This meeting was cancelled.' }
    if (a.status !== 'open' || new Date() > a.expiresAt) return { ok: false, error: 'Check-in for this meeting has closed.' }
    const me = dataset.members.find((m) => m.userId === user.id)
    if (!me) return { ok: false, error: 'You aren’t on this club’s roster.' }
    if (meeting.participants !== 'all' && !meeting.participants.includes(me.department) && roleIn(clubId) !== 'lead') return { ok: false, error: 'This meeting isn’t for your department.' }
    if (s.attendanceRecords.some((r) => r.sessionId === a.sessionId && r.memberId === me.id)) return { ok: false, error: 'You’re already checked in.', already: true }
    setClubState((all) => ({ ...all, [clubId]: { ...all[clubId], attendanceRecords: [...all[clubId].attendanceRecords, { sessionId: a.sessionId, memberId: me.id, at: new Date(), by: 'qr' }] } }))
    return { ok: true, meeting }
  }
}

// 'none' (never started), 'open' (QR active) or 'closed' (closed by the lead, or the time ran out).
export const attendanceState = (meeting, now = new Date()) => {
  const a = meeting?.attendance
  if (!a) return 'none'
  return a.status === 'open' && now <= a.expiresAt ? 'open' : 'closed'
}

export function useAllMeetingsLookup() {
  const { clubState } = useContext(StoreContext)
  return (clubId, meetingId) => clubState[clubId]?.meetings.find((m) => m.id === meetingId) || null
}

// Attendance can be opened from a day before the meeting until a day after it, and never for a cancelled one.
export function canStartAttendance(meeting) {
  if (!meeting) return { ok: false, error: 'Meeting not found.' }
  if (meeting.status === 'cancelled') return { ok: false, error: 'This meeting was cancelled.' }
  const diff = meeting.date.getTime() - Date.now()
  if (diff > 86400000) return { ok: false, error: 'Attendance can be opened on the day of the meeting.' }
  if (diff < -86400000) return { ok: false, error: 'This meeting is too old to open attendance for.' }
  return { ok: true }
}
const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

// The club as shown in the app: its fixed profile with any uploaded logo, cover, name or description on top.
export const brandedClub = (club, override) => (club && override ? { ...club, name: override.name || club.name, description: override.description || club.description, logoUpload: override.logo || null, coverUpload: override.cover || null } : club)

// The club as shown in the app, by id (the sidebar needs several at once).
export function useBrandedClub() {
  const { content } = useContext(StoreContext)
  return (id) => brandedClub(getClub(id), content.clubs[id])
}

// What may this person edit? Leads of the club can edit everything; anyone else only what was granted.
// Branding and event visuals are separate grants. An event-visuals grant covers 'all' events or listed ones.
export function useContentAccessFor() {
  const { user, roleIn } = useAuth()
  const { content } = useContext(StoreContext)
  return (clubId) => {
    const lead = roleIn(clubId) === 'lead'
    const me = getDataset(clubId)?.members.find((m) => m.userId === user?.id)
    const mine = lead || !me ? [] : content.permissions.filter((p) => p.clubId === clubId && p.memberId === me.id)
    const events = mine.filter((p) => p.type === 'event-visuals')
    const canBrand = lead || mine.some((p) => p.type === 'branding')
    const canEditEvent = (eventId) => lead || events.some((p) => p.scope === 'all' || p.scope.includes(eventId))
    return { isAdmin: lead, canBrand, canEditEvent, canManagePermissions: lead, hasAny: lead || canBrand || events.length > 0, eventScope: events }
  }
}

// Branding, event visuals and permission changes. The access checks mirror what the database will enforce.
export function useContentActions(clubId) {
  const { changeContent, content } = useContext(StoreContext)
  const access = useContentAccessFor()(clubId)
  const { user } = useAuth()
  const { events } = useEventsStore()
  const deny = { ok: false, error: 'You don’t have permission to change this.' }
  const eventInClub = (eventId) => events.some((e) => e.id === eventId && e.clubId === clubId)
  return {
    content, access,
    setClubBranding: (changes) => (access.canBrand ? changeContent((c) => ({ ...c, clubs: { ...c.clubs, [clubId]: { ...c.clubs[clubId], ...changes } } })) : deny),
    setEventVisual: (eventId, changes) => (access.canEditEvent(eventId) && eventInClub(eventId)
      ? changeContent((c) => ({ ...c, events: { ...c.events, [eventId]: { ...c.events[eventId], ...changes } } })) : deny),
    grant: (memberId, type, scope = 'all') => (access.canManagePermissions
      ? changeContent((c) => ({ ...c, permissions: [...c.permissions.filter((p) => !(p.clubId === clubId && p.memberId === memberId && p.type === type)), { id: `cp-${Date.now()}`, clubId, memberId, type, scope, grantedBy: user.name, at: Date.now() }] })) : deny),
    revoke: (permissionId) => (access.canManagePermissions
      ? changeContent((c) => ({ ...c, permissions: c.permissions.filter((p) => !(p.id === permissionId && p.clubId === clubId)) })) : deny),
  }
}

// Read-only view of every club's stored data, for screens that span clubs (the college calendar).
export function useAllClubState() {
  const { clubState } = useContext(StoreContext)
  return clubState
}

// Meeting and deadline actions for any club (a lead of THAT club only: the database enforces this later).
export function useCalendarActions() {
  const { setClubState } = useContext(StoreContext)
  const patch = (clubId, change) => setClubState((s) => ({ ...s, [clubId]: { ...s[clubId], ...change(s[clubId]) } }))
  return {
    addEntry: (clubId, entry) => patch(clubId, (s) => ({ meetings: [...s.meetings, withMeetingDefaults({ kind: 'meeting', ...entry, id: `mt-${Date.now()}-${s.meetings.length}` })] })),
    updateEntry: (clubId, id, changes) => patch(clubId, (s) => ({ meetings: s.meetings.map((m) => (m.id === id ? { ...m, ...changes } : m)) })),
    removeEntry: (clubId, id) => patch(clubId, (s) => ({ meetings: s.meetings.filter((m) => m.id !== id) })),
  }
}
