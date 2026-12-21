import { useState } from 'react'
import { useLeadData } from './LeadDataContext.jsx'
import { formatLongDate } from '../../utils/dates.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// A pending invitation past its expiry date counts as expired.
const effectiveStatus = (inv) => (inv.status === 'Pending' && inv.expires < new Date() ? 'Expired' : inv.status)
const tone = { Pending: 'pill--accent', Accepted: 'pill--success', Expired: 'pill--warn', Revoked: 'pill--neutral' }

export default function InvitationsSection() {
  const { invitations, addInvitation, revokeInvitation, departments } = useLeadData()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Member')
  const [department, setDepartment] = useState(departments[0])
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!emailPattern.test(clean)) return setError('Enter a valid email address.')
    if (invitations.some((i) => i.email === clean && effectiveStatus(i) === 'Pending')) return setError('That person already has a pending invitation.')
    addInvitation({ email: clean, role, department })
    setEmail(''); setError(''); setOpen(false)
  }

  return (
    <section>
      <div className="section-head">
        <h2>Invitations</h2>
        {!open && <button className="btn btn--ghost" onClick={() => setOpen(true)}>Invite member</button>}
      </div>
      <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>
        Joining is by invitation only. Each invitation is for one person and one role, and expires after 7 days.
        Emails are sent once the backend is connected.
      </p>

      {open && (
        <form className="panel form-grid" onSubmit={submit} style={{ marginBottom: 'var(--space-4)' }}>
          <label className="field field--wide"><span>Student email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@college.edu" /></label>
          <label className="field"><span>Role</span>
            <select value={role} onChange={(e) => setRole(e.target.value)}><option>Member</option><option>Department Lead</option></select></label>
          <label className="field"><span>Department</span>
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>{departments.map((d) => <option key={d}>{d}</option>)}</select></label>
          {error && <p className="notice notice--error field--wide" role="alert">{error}</p>}
          <div className="form-actions field--wide">
            <button type="submit" className="btn btn--primary">Send invitation</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setOpen(false); setError('') }}>Cancel</button>
          </div>
        </form>
      )}

      <ul className="rows">
        {invitations.map((inv) => {
          const status = effectiveStatus(inv)
          return (
            <li key={inv.id} className="row">
              <div className="row__main">
                <strong>{inv.email}</strong>
                <small>{inv.role} · {inv.department} · {status === 'Pending' ? `Expires ${formatLongDate(inv.expires)}` : status === 'Accepted' ? 'Joined the club' : `Sent ${formatLongDate(inv.sent)}`}</small>
              </div>
              <span className={`pill ${tone[status]}`}>{status}</span>
              {status === 'Pending' && <button className="btn btn--ghost" onClick={() => revokeInvitation(inv.id)}>Revoke</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
