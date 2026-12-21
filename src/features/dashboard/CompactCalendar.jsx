import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { CATEGORIES, CATEGORY_COLORS, addMonths, isSameDay, itemsOnDay, monthGrid } from '../calendar/calendarModel.js'
import { formatTime } from '../../utils/dates.js'

const dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

// A compact month preview with the selected day's schedule underneath. The full calendar is a separate page.
export default function CompactCalendar({ items, base }) {
  const today = new Date()
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(today)
  const grid = monthGrid(month)
  const days = grid.slice(35).every((d) => d.getMonth() !== month.getMonth()) ? grid.slice(0, 35) : grid
  const day = itemsOnDay(items, selected)
  return (
    <div className="ccal">
      <div className="ccal__head">
        <h3>{month.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</h3>
        <span>
          <button className="icon-btn icon-btn--sm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><Icon name="chevronLeft" size={16} /></button>
          <button className="icon-btn icon-btn--sm" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><Icon name="chevronRight" size={16} /></button>
        </span>
      </div>
      <div className="ccal__grid" role="grid" aria-label="Month preview">
        {dow.map((d, i) => <span key={i} className="ccal__dow">{d}</span>)}
        {days.map((d) => {
          const cats = [...new Set(itemsOnDay(items, d).map((i) => i.category))].slice(0, 3)
          const cls = ['ccal__day', d.getMonth() !== month.getMonth() && 'is-out', isSameDay(d, today) && 'is-today', isSameDay(d, selected) && 'is-selected'].filter(Boolean).join(' ')
          return (
            <button key={d.toISOString()} className={cls} aria-label={d.toDateString()} aria-pressed={isSameDay(d, selected)} onClick={() => setSelected(d)}>
              {d.getDate()}
              <span className="ccal__dots">{cats.map((c) => <i key={c} style={{ background: CATEGORY_COLORS[c] }} />)}</span>
            </button>
          )
        })}
      </div>
      <div className="ccal__day-list" aria-live="polite">
        <strong>{selected.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>
        {day.length === 0 ? <p className="muted">Nothing scheduled.</p> : (
          <ul>
            {day.slice(0, 4).map((i) => (
              <li key={i.id}>
                <i style={{ background: CATEGORY_COLORS[i.category] }} />
                <span>{i.href ? <Link to={i.href}>{i.title}</Link> : i.title}<small>{i.allDay ? CATEGORIES[i.category].label : `${formatTime(i.start)} · ${CATEGORIES[i.category].label}`}</small></span>
              </li>
            ))}
            {day.length > 4 && <li className="muted">+{day.length - 4} more</li>}
          </ul>
        )}
      </div>
      <Link to={`${base}/calendar`} className="ccal__open">Open calendar <Icon name="chevronRight" size={14} /></Link>
    </div>
  )
}
