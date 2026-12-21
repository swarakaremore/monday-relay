import { addDays, isSameDay, startOfDay, CATEGORIES } from './calendarModel.js'
import { getClub } from '../../data/sampleData.js'
import { formatTime } from '../../utils/dates.js'

// Agenda: the next 60 days as a plain list, grouped by day.
export default function AgendaView({ anchor, items, onSelect, days = 60 }) {
  const start = startOfDay(anchor), end = addDays(start, days)
  const list = items.filter((i) => i.start < end && (i.end >= start || isSameDay(i.start, start))).sort((a, b) => a.start - b.start)
  const groups = []
  list.forEach((i) => { const last = groups[groups.length - 1]; if (last && isSameDay(last.date, i.start)) last.items.push(i); else groups.push({ date: startOfDay(i.start), items: [i] }) })
  if (groups.length === 0) return <div className="empty"><p>Nothing scheduled in the next {days} days.</p></div>
  return (
    <div className="ag">
      {groups.map((g) => (
        <section key={g.date.toISOString()} className="ag__day">
          <h3>{g.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}{isSameDay(g.date, new Date()) && <span className="ag__today">Today</span>}</h3>
          <ul>
            {g.items.map((i) => (
              <li key={i.id}>
                <button className="ag__row" onClick={() => onSelect(i)}>
                  <span className="ag__time">{i.allDay ? 'All day' : formatTime(i.start)}</span>
                  <i className={`ag__dot cal-ev--${i.category}`} />
                  <span className="ag__title">{i.title}</span>
                  <span className="ag__meta">{CATEGORIES[i.category].label} · {getClub(i.clubId)?.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
