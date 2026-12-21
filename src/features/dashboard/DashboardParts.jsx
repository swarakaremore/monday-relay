import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import ClubAvatar from '../../components/ClubAvatar.jsx'
import { formatLongDate, formatTime } from '../../utils/dates.js'

// Small building blocks shared by the lead and member dashboards, so both read as one design.

export function Panel({ title, count, link, children, className = '' }) {
  return (
    <section className={`dpanel ${className}`}>
      <header className="dpanel__head">
        <h2>{title}{count != null && <span className="dpanel__count">{count}</span>}</h2>
        {link && <Link to={link.to}>{link.label}</Link>}
      </header>
      {children}
    </section>
  )
}

export function DashHeader({ club, base, role, greeting, summary }) {
  return (
    <header className="dhead">
      <ClubAvatar club={club} size="lg" />
      <div className="dhead__text">
        <h1>{club.name}<span className="dhead__role">{role}</span></h1>
        <p>{greeting} <span>{summary}</span></p>
      </div>
    </header>
  )
}

export function StatStrip({ stats }) {
  return (
    <dl className="statstrip">
      {stats.map((s) => (
        <div key={s.label} className={s.tone ? `is-${s.tone}` : ''}>
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
          {s.note && <small>{s.note}</small>}
        </div>
      ))}
    </dl>
  )
}

const severityLabel = { high: 'Overdue', medium: 'Draft', review: 'Review' }
const iconFor = { tasks: 'tasks', events: 'events', attendance: 'attendance' }

// Items: { id, severity: 'high' | 'medium' | 'review', icon, title, detail, label?, action: { label, to?, onClick? } }
export function ActionCentre({ items, empty, limit = 5, moreTo }) {
  const rank = { high: 0, medium: 1, review: 2 }
  const sorted = [...items].sort((a, b) => rank[a.severity] - rank[b.severity] || (a.order ?? 0) - (b.order ?? 0))
  const shown = sorted.slice(0, limit)
  const counts = { high: 0, medium: 0, review: 0 }
  items.forEach((i) => { counts[i.severity] += 1 })
  return (
    <Panel title="Action Centre" count={items.length > 0 ? `${items.length} outstanding` : null} className="dpanel--actions">
      {items.length === 0 ? (
        <div className="allclear"><span><Icon name="check" size={18} /></span><div><strong>All clear</strong><p>{empty}</p></div></div>
      ) : (
        <>
          <ul className="actions">
            {shown.map((i) => (
              <li key={i.id} className={`action action--${i.severity}`}>
                <span className="action__icon"><Icon name={iconFor[i.icon] || 'alert'} size={16} /></span>
                <div className="action__body">
                  <strong>{i.title}</strong>
                  <small>{i.detail}</small>
                </div>
                <span className={`sev sev--${i.severity}`}><i />{i.label || severityLabel[i.severity]}</span>
                {i.action.to
                  ? <Link to={i.action.to} className="btn btn--ghost btn--sm">{i.action.label}</Link>
                  : <button className="btn btn--ghost btn--sm" onClick={i.action.onClick}>{i.action.label}</button>}
              </li>
            ))}
          </ul>
          {sorted.length > shown.length && <Link to={moreTo} className="actions__more">{sorted.length - shown.length} more to review</Link>}
        </>
      )}
    </Panel>
  )
}

export function AgendaList({ items, base }) {
  return (
    <Panel title="Agenda" link={{ to: `${base}/calendar`, label: 'Open calendar' }}>
      {items.length === 0 ? <p className="muted dpanel__empty">Nothing scheduled.</p> : (
        <ul className="agenda">
          {items.slice(0, 5).map((i) => (
            <li key={i.id}>
              <span className="agenda__date"><small>{i.date.toLocaleString('en-IN', { month: 'short' })}</small><strong>{i.date.getDate()}</strong></span>
              <div className="agenda__body"><Link to={i.href}>{i.title}</Link><small>{formatLongDate(i.date).split(',')[0]} · {formatTime(i.date)}</small></div>
              <span className={`tag tag--${i.kind === 'Meeting' ? 'meeting' : i.kind === 'Event' ? 'event' : 'draft'}`}>{i.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function ActivityFeed({ activity }) {
  return (
    <Panel title="Recent activity">
      {activity.length === 0 ? <p className="muted dpanel__empty">No activity yet.</p> : (
        <ul className="feed2">{activity.slice(0, 5).map((a) => <li key={a.id}><i /><span>{a.text}</span><small>{a.when}</small></li>)}</ul>
      )}
    </Panel>
  )
}

export function Deadlines({ rows, base }) {
  return (
    <Panel title="Upcoming deadlines" link={{ to: `${base}/tasks`, label: 'All tasks' }}>
      {rows.length === 0 ? <p className="muted dpanel__empty">No upcoming deadlines.</p> : (
        <ul className="deadlines">
          {rows.map((r) => <li key={r.id}><span>{r.title}<small>{r.who}</small></span><em className={r.late ? 'is-late' : ''}>{r.when}</em></li>)}
        </ul>
      )}
    </Panel>
  )
}

export function QuickActions({ actions }) {
  return (
    <Panel title="Quick actions">
      <ul className="quick">
        {actions.map((a) => <li key={a.label}><Link to={a.to}><Icon name={a.icon} size={16} />{a.label}<Icon name="chevronRight" size={14} /></Link></li>)}
      </ul>
    </Panel>
  )
}
