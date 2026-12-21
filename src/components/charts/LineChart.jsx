// Line chart for percentages (0 to 100). data = [{ label, value }]. Optional dashed threshold line.
export default function LineChart({ data, threshold, thresholdLabel, ariaLabel }) {
  const W = 600, H = 230, pad = { l: 38, r: 14, t: 14, b: 30 }
  const x = (i) => pad.l + (data.length < 2 ? 0 : (i * (W - pad.l - pad.r)) / (data.length - 1))
  const y = (v) => pad.t + (1 - v / 100) * (H - pad.t - pad.b)
  const points = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')
  return (
    <svg className="linechart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
          <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="chart-text">{v}%</text>
        </g>
      ))}
      {threshold != null && (
        <g>
          <line x1={pad.l} x2={W - pad.r} y1={y(threshold)} y2={y(threshold)} stroke="var(--color-warn)" strokeDasharray="5 4" />
          <text x={W - pad.r} y={y(threshold) - 6} textAnchor="end" className="chart-text chart-text--warn">{thresholdLabel}</text>
        </g>
      )}
      <polyline points={points} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (
        <g key={d.label + i}>
          <circle cx={x(i)} cy={y(d.value)} r="4" fill="var(--surface)" stroke="var(--color-accent)" strokeWidth="2"><title>{`${d.label}: ${d.value}%`}</title></circle>
          <text x={x(i)} y={H - 8} textAnchor="middle" className="chart-text">{d.label}</text>
        </g>
      ))}
    </svg>
  )
}
