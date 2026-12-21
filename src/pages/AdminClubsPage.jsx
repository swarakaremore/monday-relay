import { useState } from 'react'
import { allClubs } from '../data/sampleData.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AdminClubsPage() {
  const [clubs, setClubs] = useState(allClubs.map((c) => ({ id: c.id, name: c.name, description: c.description, lead: c.lead, members: c.memberCount, pending: false })))
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [leadEmail, setLeadEmail] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the club a name.')
    if (!emailPattern.test(leadEmail.trim())) return setError('Enter the email of the student who will lead the club.')
    if (clubs.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())) return setError('A club with that name already exists.')
    setClubs((list) => [...list, { id: `new-${Date.now()}`, name: name.trim(), description: description.trim(), lead: leadEmail.trim().toLowerCase(), members: 0, pending: true }])
    setName(''); setDescription(''); setLeadEmail(''); setError(''); setCreating(false)
  }

  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Clubs</h1>
          <p className="muted">Create clubs and choose each club’s first lead. After that, the lead runs the club.</p>
        </div>
        {!creating && <button className="btn btn--primary" onClick={() => setCreating(true)}>New club</button>}
      </header>

      {creating && (
        <form className="panel form-grid" onSubmit={submit}>
          <h2>New club</h2>
          <label className="field"><span>Club name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>First club lead (email)</span><input type="email" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} /></label>
          <label className="field field--wide"><span>Description</span><input value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          {error && <p className="notice notice--error field--wide" role="alert">{error}</p>}
          <div className="form-actions field--wide">
            <button type="submit" className="btn btn--primary">Create club</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setCreating(false); setError('') }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="data-table-wrap">
        <table className="data-table">
          <thead><tr><th>Club</th><th>Club lead</th><th>Members</th><th>Status</th></tr></thead>
          <tbody>
            {clubs.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.name}<small>{c.description}</small></th>
                <td>{c.lead}</td>
                <td>{c.members}</td>
                <td><span className={`pill ${c.pending ? 'pill--accent' : 'pill--success'}`}>{c.pending ? 'Lead invited' : 'Active'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
