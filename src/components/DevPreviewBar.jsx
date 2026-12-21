import { useAuth, scenarios } from '../auth/AuthContext.jsx'
// Development-only account switcher. Not rendered in production builds (see AuthContext).
// Kept as a small collapsed tab in the bottom-right so it never covers the app.
export default function DevPreviewBar() {
  const { previewEnabled, scenario, setScenario } = useAuth()
  if (!previewEnabled) return null
  return (
    <details className="devbar">
      <summary>Dev preview: {scenarios[scenario].label.split(',')[0].split(' (')[0]}</summary>
      <label>
        <span className="sr-only">View as</span>
        <select value={scenario} onChange={(e) => setScenario(e.target.value)} aria-label="Dev preview: view as">
          {Object.entries(scenarios).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>
      </label>
    </details>
  )
}
