import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { getClub } from '../data/sampleData.js'
import { formatJoined } from './LeadMembersPage.jsx'
const roleLabel = { lead: 'Club Lead', member: 'Member' }

// Real accounts only: edit the three fields the database lets a person change.
function EditProfile({ user }) {
  const { saveProfile, profileError } = useAuth()
  const [name, setName] = useState(user.name)
  const [branch, setBranch] = useState(user.branch || '')
  const [year, setYear] = useState(user.year || '')
  const [state, setState] = useState({ busy: false, msg: null })
  const save = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setState({ busy: false, msg: { ok: false, text: 'Your name can’t be empty.' } })
    setState({ busy: true, msg: null })
    const r = await saveProfile({ fullName: name, branch, yearOfStudy: year })
    setState({ busy: false, msg: r.ok ? { ok: true, text: 'Profile saved.' } : { ok: false, text: r.error } })
  }
  return (
    <form className="form profile__edit" onSubmit={save}>
      {profileError && <p className="notice notice--error" role="alert">{profileError}</p>}
      <label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      <label className="field"><span>Email</span><input value={user.email} disabled /></label>
      <label className="field"><span>Branch</span><input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="e.g. Computer Engineering" /></label>
      <label className="field"><span>Year</span>
        <select value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">Not set</option>
          {['First year', 'Second year', 'Third year', 'Fourth year'].map((y) => <option key={y}>{y}</option>)}
        </select></label>
      <button className="btn btn--primary" disabled={state.busy}>{state.busy ? 'Saving…' : 'Save profile'}</button>
      {state.msg && <p className={`notice ${state.msg.ok ? 'notice--ok' : 'notice--error'}`} role="status">{state.msg.text}</p>}
    </form>
  )
}

export default function ProfilePage() {
  const { user, memberships, signOut, authMode } = useAuth()
  const navigate = useNavigate()
  const real = authMode === 'supabase'
  const logout = async () => { await signOut(); navigate('/') }
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Profile</h1>
        <p className="muted">Your account details and your role in each club.</p>
      </header>
      <div className="overview">
        <section className="panel profile">
          <span className="avatar avatar--lg">{user.initials}</span>
          <h2>{user.name}</h2>
          {real && <p><span className="pill pill--success">Live account</span></p>}
          {real ? <EditProfile user={user} /> : <dl className="facts">
            <div><dt>Email</dt><dd>{user.email}</dd></div><div><dt>College</dt><dd>{user.college}</dd></div>
            {user.branch && <div><dt>Branch</dt><dd>{user.branch}</dd></div>}
            {user.year && <div><dt>Year</dt><dd>{user.year}</dd></div>}
          </dl>}
          {real
            ? <p className="muted">Your account, sign-in and profile are real. Clubs, events, tasks, attendance and analytics still show sample data.</p>
            : <p className="muted">This is a sample account. Editing is switched on when the backend is connected.</p>}
          <button className="btn btn--ghost" onClick={logout}>Sign out</button>
        </section>
        <section>
          <div className="section-head"><h2>Your roles</h2></div>
          <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>Everyone is a student. Member and Lead are added per club, and never carry over to another club.</p>
          {memberships.length === 0 ? <div className="empty"><p>You’re a student with no club memberships yet.</p></div> : (
            <ul className="rows">
              {memberships.map((m) => (
                <li key={m.clubId} className="row">
                  <span className="avatar avatar--sm" style={{ background: getClub(m.clubId).tone }}>{getClub(m.clubId).initials}</span>
                  <div className="row__main"><strong>{getClub(m.clubId).name}</strong><small>{m.department}{m.joined ? ` · Joined ${formatJoined(m.joined)}` : ''}</small></div>
                  <span className="pill pill--accent">{roleLabel[m.role]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
