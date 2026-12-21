import { useTheme } from '../features/theme/ThemeContext.jsx'

const options = [
  { id: 'light', label: 'Light', note: 'Bright surfaces with navy text.' },
  { id: 'dark', label: 'Dark', note: 'Low-glare surfaces for evenings and dim rooms.' },
  { id: 'system', label: 'System default', note: 'Match your device and switch automatically.' },
]

// Account settings. Appearance is the only section for now. Theme is chosen only here (not in the navbar or on the login page).
export default function SettingsPage() {
  const { preference, resolved, setPreference } = useTheme()
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Settings</h1>
        <p className="muted">Preferences for your Relay account.</p>
      </header>

      <section className="panel settings" aria-labelledby="appearance-h">
        <div className="section-head"><h2 id="appearance-h">Appearance</h2></div>
        <p className="muted">Choose how Relay looks. Your choice is saved on this device{preference === 'system' ? ` and is following your device, which is currently ${resolved}` : ''}.</p>
        <div className="theme-opts" role="radiogroup" aria-label="Theme">
          {options.map((o) => (
            <label key={o.id} className={`theme-opt${preference === o.id ? ' is-selected' : ''}`}>
              <input type="radio" name="theme" value={o.id} checked={preference === o.id} onChange={() => setPreference(o.id)} />
              <span className={`theme-opt__preview theme-opt__preview--${o.id}`} aria-hidden="true"><i /><i /><i /></span>
              <span className="theme-opt__text"><strong>{o.label}</strong><small>{o.note}</small></span>
            </label>
          ))}
        </div>
      </section>
    </div>
  )
}
