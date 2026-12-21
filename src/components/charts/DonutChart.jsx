// Donut chart. segments = [{ label, value, color }]
export default function DonutChart({ segments, centerValue, centerLabel }) {
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1
  let offset = 0
  return (
    <div className="donut">
      <svg viewBox="0 0 120 120" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--color-surface)" strokeWidth="14" />
        {segments.map((seg) => {
          const length = (seg.value / total) * circumference
          const circle = (
            <circle key={seg.label} cx="60" cy="60" r={radius} fill="none" stroke={seg.color} strokeWidth="14"
              strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} transform="rotate(-90 60 60)" />
          )
          offset += length
          return circle
        })}
        <text x="60" y="60" textAnchor="middle" className="donut__value">{centerValue}</text>
        <text x="60" y="76" textAnchor="middle" className="donut__label">{centerLabel}</text>
      </svg>
      <ul className="legend">
        {segments.map((s) => (
          <li key={s.label}><i style={{ background: s.color }} />{s.label}<strong>{s.value}</strong></li>
        ))}
      </ul>
    </div>
  )
}
