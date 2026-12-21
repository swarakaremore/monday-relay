import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCheckIn, useAllMeetingsLookup } from '../features/clubs/ClubStore.jsx'
import { formatLongDate, formatTime } from '../utils/dates.js'

// Where the QR code leads. Checking in is a deliberate tap, not automatic. Needs login (RequireAuth).
// The checks run in the browser for now; with the backend the check_in database function does them instead.
export default function CheckInPage() {
  const { clubId, meetingId, token } = useParams()
  const checkIn = useCheckIn()
  const lookup = useAllMeetingsLookup()
  const [result, setResult] = useState(null)
  useEffect(() => setResult(null), [clubId, meetingId, token]) // a new code is a new check-in
  const meeting = lookup(clubId, meetingId)
  return (
    <div className="page" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 className="page__title">Meeting check-in</h1>
      {meeting && <p className="muted">{meeting.title} · {formatLongDate(meeting.date)}, {formatTime(meeting.date)}</p>}
      {result?.ok ? (
        <>
          <p className="notice notice--ok" role="status">You’re checked in. Your attendance has been recorded.</p>
          <Link to={`/club/${clubId}/attendance`} className="btn btn--ghost" style={{ justifySelf: 'start' }}>See my attendance</Link>
        </>
      ) : (
        <>
          {result && <p className="notice notice--error" role="alert">{result.error}</p>}
          {!result?.already && <button className="btn btn--primary btn--lg" onClick={() => setResult(checkIn(clubId, meetingId, token))}>Check me in</button>}
        </>
      )}
    </div>
  )
}
