import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { useAuth } from '../auth/AuthContext.jsx'
import { attendanceState, canStartAttendance, useClub } from '../features/clubs/ClubStore.jsx'
import { useNotifications } from '../features/notifications/notifications.jsx'
import MeetingForm from '../features/meetings/MeetingForm.jsx'
import { isForMember, meetingStatus, recipients } from '../features/meetings/meetingUtils.js'
import { formatLongDate, formatTime } from '../utils/dates.js'

const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export default function MeetingDetailPage() {
  const { meetingId } = useParams()
  const { user } = useAuth()
  const { club, clubId, base, isLead, myMember, meetings, members, departments, allSessions, attendanceRecords, updateMeeting, cancelMeeting, startAttendance, closeAttendance, markPresent } = useClub()
  const { notify } = useNotifications()
  const [editing, setEditing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [minutes, setMinutes] = useState(15)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(() => new Date())
  const meeting = meetings.find((m) => m.id === meetingId)
  const state = attendanceState(meeting, now)

  useEffect(() => {
    if (state !== 'open') return undefined
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [state])

  const checkInUrl = meeting?.attendance && `${window.location.origin}/checkin/${clubId}/${meeting.id}/${meeting.attendance.token}`
  const [qr, setQr] = useState('')
  useEffect(() => { if (state === 'open' && checkInUrl) QRCode.toDataURL(checkInUrl, { margin: 1, width: 440 }).then(setQr, () => setQr('')); else setQr('') }, [state, checkInUrl])

  const present = useMemo(() => new Set(attendanceRecords.filter((r) => r.sessionId === meeting?.attendance?.sessionId).map((r) => r.memberId)), [attendanceRecords, meeting])
  const people = useMemo(() => (meeting ? members.filter((m) => m.status === 'Active' && (meeting.participants === 'all' || meeting.participants.includes(m.department))) : []), [members, meeting])

  if (!meeting || !isForMember(meeting, isLead, myMember)) {
    return <div className="page"><h1 className="page__title">Meeting not found</h1><p className="muted">It doesn’t exist, or it isn’t for you.</p><Link to={`${base}/meetings`} className="btn btn--ghost" style={{ justifySelf: 'start' }}>Back to meetings</Link></div>
  }
  const status = meetingStatus(meeting, now)
  const cancelled = meeting.status === 'cancelled'
  const startCheck = canStartAttendance(meeting)
  const mine = myMember && present.has(myMember.id)

  const save = (values) => {
    updateMeeting(meeting.id, values)
    const moved = values.date.getTime() !== meeting.date.getTime()
    const to = recipients(values, members, user.id)
    if (to.length) notify(to, { text: moved ? `“${values.title}” was moved to ${formatLongDate(values.date)}, ${formatTime(values.date)}` : `“${values.title}” was updated`, clubId, link: `${base}/meetings/${meeting.id}` })
    setEditing(false); setNotice(moved ? 'Meeting rescheduled. Participants have been notified.' : 'Meeting updated.')
  }
  const cancel = () => {
    cancelMeeting(meeting.id, reason.trim())
    const to = recipients(meeting, members, user.id)
    if (to.length) notify(to, { text: `“${meeting.title}” was cancelled${reason.trim() ? `: ${reason.trim()}` : ''}`, clubId, link: `${base}/meetings/${meeting.id}` })
    setCancelling(false); setNotice('Meeting cancelled. Participants have been notified.')
  }
  const start = () => { const r = startAttendance(meeting.id, minutes); setError(r.ok ? '' : r.error); setNow(new Date()) }

  return (
    <div className="page">
      <Link to={`${base}/meetings`} className="back-link">‹ All meetings</Link>
      <header className="page__head">
        <h1 className="page__title">{meeting.title}</h1>
        <p className="muted"><span className={`pill ${cancelled ? 'pill--danger' : status === 'completed' ? 'pill--neutral' : 'pill--success'}`}>{cancelled ? 'Cancelled' : status === 'completed' ? 'Completed' : 'Upcoming'}</span>{' '}{formatLongDate(meeting.date)}, {formatTime(meeting.date)}</p>
      </header>
      {notice && <p className="notice notice--ok" role="status">{notice}</p>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}

      {editing ? <MeetingForm initial={meeting} departments={departments} onSubmit={save} onCancel={() => setEditing(false)} /> : (
        <div className="mtg-detail">
          <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            <section className="panel">
              <dl className="facts">
                <div><dt>When</dt><dd>{formatLongDate(meeting.date)}, {formatTime(meeting.date)}</dd></div>
                <div><dt>Where</dt><dd>{meeting.location ? (/^https?:\/\//.test(meeting.location) ? <a href={meeting.location} target="_blank" rel="noreferrer">{meeting.location}</a> : meeting.location) : 'Not set'}</dd></div>
                <div><dt>For</dt><dd>{meeting.participants === 'all' ? 'All members' : meeting.participants.join(', ')}</dd></div>
              </dl>
              <h2 style={{ fontSize: '1rem', marginTop: 'var(--space-4)' }}>Agenda</h2>
              <p className="detail__text">{meeting.agenda || 'No agenda added.'}</p>
              {cancelled && <p className="notice notice--error">Cancelled{meeting.cancelReason ? `: ${meeting.cancelReason}` : ''}</p>}
            </section>

            {isLead && (state !== 'none' || status === 'completed') && state !== 'none' && (
              <section className="panel">
                <div className="section-head"><h2>Attendance</h2><span className="muted">{present.size} of {people.length} present</span></div>
                <ul className="rows">
                  {people.map((m) => (
                    <li key={m.id} className="row">
                      <div className="row__main"><strong>{m.name}</strong><small>{m.department}</small></div>
                      {present.has(m.id) ? <span className="pill pill--success">Present</span> : (
                        <>
                          <span className="pill pill--neutral">{state === 'open' ? 'Not yet' : 'Absent'}</span>
                          <button className="btn btn--ghost btn--sm" onClick={() => markPresent(meeting.id, m.id)}>Mark present</button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="muted lead-note">Full history and defaulters are on the <Link to={`${base}/attendance`}>Attendance</Link> page.</p>
              </section>
            )}
          </div>

          <aside className="panel" style={{ display: 'grid', gap: 'var(--space-3)', alignContent: 'start' }}>
            <h2 style={{ fontSize: '1rem' }}>Attendance</h2>
            {isLead ? (
              state === 'open' ? (
                <div className="qrbox">
                  {qr ? <img src={qr} alt="Check-in QR code" /> : <p className="muted">Preparing code…</p>}
                  <p><strong>Check-in open</strong> · closes in {clock(meeting.attendance.expiresAt - now)}</p>
                  <Link to={`/checkin/${clubId}/${meeting.id}/${meeting.attendance.token}`} className="btn btn--ghost btn--sm">Open check-in link</Link>
                  <button className="btn btn--ghost" onClick={() => closeAttendance(meeting.id)}>Close attendance now</button>
                </div>
              ) : state === 'closed' ? (
                <p className="muted">Attendance was taken for this meeting: {present.size} present. {allSessions.some((s) => s.id === meeting.attendance.sessionId) ? 'It’s counted in the club’s attendance records.' : ''}</p>
              ) : (
                <>
                  <p className="muted">Starts a time-limited QR check-in. Members scan it while logged in.</p>
                  <label className="field"><span>Open for</span><select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option></select></label>
                  <button className="btn btn--primary" onClick={start} disabled={!startCheck.ok}>Start attendance</button>
                  {!startCheck.ok && <small className="muted">{startCheck.error}</small>}
                </>
              )
            ) : (
              state === 'open' && !mine ? (
                <>
                  <p className="muted">Check-in is open. Scan the QR code your lead shows, or use the link.</p>
                  <Link to={`/checkin/${clubId}/${meeting.id}/${meeting.attendance.token}`} className="btn btn--primary">Check in</Link>
                </>
              ) : mine ? <p><span className="pill pill--success">You were present</span></p>
                : state === 'closed' ? <p><span className="pill pill--neutral">Absent</span></p>
                  : <p className="muted">Attendance hasn’t started.</p>
            )}

            {isLead && !cancelled && (
              <div style={{ display: 'grid', gap: 'var(--space-2)', borderTop: '1px solid var(--color-line)', paddingTop: 'var(--space-3)' }}>
                <button className="btn btn--ghost" onClick={() => setEditing(true)}>Edit or reschedule</button>
                {cancelling ? (
                  <>
                    <label className="field"><span>Reason (optional)</span><input value={reason} onChange={(e) => setReason(e.target.value)} /></label>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}><button className="btn btn--danger" onClick={cancel}>Cancel meeting</button><button className="btn btn--ghost" onClick={() => setCancelling(false)}>Keep it</button></div>
                  </>
                ) : <button className="btn btn--ghost" onClick={() => setCancelling(true)}>Cancel meeting</button>}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
