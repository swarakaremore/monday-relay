import { useState } from 'react'
import { useLeadData } from '../features/lead/LeadDataContext.jsx'
import { useThreshold } from '../features/attendance/threshold.jsx'

export default function LeadSettingsPage() {
  const { clubProfile, setClubProfile } = useLeadData()
  const { threshold, setThreshold } = useThreshold()
  const [values, setValues] = useState(clubProfile)
  const [saved, setSaved] = useState(false)
  const set = (key) => (e) => { setValues((v) => ({ ...v, [key]: e.target.value })); setSaved(false) }

  const save = (e) => {
    e.preventDefault()
    if (!values.name.trim()) return
    setClubProfile({ ...values, name: values.name.trim() })
    setSaved(true)
  }
  const changeThreshold = (value) => {
    const n = Math.round(Number(value))
    setThreshold(Number.isNaN(n) ? 0 : Math.min(100, Math.max(0, n)))
  }

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Settings</h1>
        <p className="muted">Your club’s public profile and attendance rules.</p>
      </header>

      <form className="panel form-grid" onSubmit={save}>
        <h2>Club profile</h2>
        <label className="field field--wide"><span>Club name</span><input value={values.name} onChange={set('name')} required /></label>
        <label className="field field--wide"><span>One-line description</span><input value={values.description} onChange={set('description')} /></label>
        <label className="field field--wide"><span>About</span><textarea rows="4" value={values.about} onChange={set('about')} /></label>
        <label className="field"><span>Faculty advisor</span><input value={values.advisor} onChange={set('advisor')} /></label>
        <label className="field"><span>Meets</span><input value={values.meets} onChange={set('meets')} /></label>
        <p className="muted field--wide">The club cover image is uploaded once file storage is connected.</p>
        <div className="form-actions field--wide">
          <button type="submit" className="btn btn--primary">Save changes</button>
          {saved && <span className="muted" role="status">Saved for this session. Permanent saving comes with the backend.</span>}
        </div>
      </form>

      <section className="panel">
        <div className="section-head"><h2>Attendance</h2></div>
        <label className="field">
          <span>Defaulter threshold: members below this percentage are flagged</span>
          <div className="threshold">
            <input type="range" min="0" max="100" step="5" value={threshold} onChange={(e) => changeThreshold(e.target.value)} aria-label="Defaulter threshold percentage" />
            <input type="number" min="0" max="100" value={threshold} onChange={(e) => changeThreshold(e.target.value)} aria-label="Threshold percentage" />
            <span>%</span>
          </div>
        </label>
      </section>
    </div>
  )
}
