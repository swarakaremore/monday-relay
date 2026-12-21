import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { sameDay, formatTime } from '../../utils/dates.js'

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const typeLabel = { event: 'Event', task: 'Task deadline', meeting: 'Meeting' }

// Month calendar. `items` = [{ id, title, date, type: 'event' | 'task' | 'meeting' }].
// Selecting a day lists what is scheduled on it.
export default function Calendar({ items }) {
  const today = new Date()
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(today)

  const firstWeekday = month.getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ]
  const itemsOn = (day) => items.filter((item) => sameDay(item.date, day))
  const shift = (delta) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  const selectedItems = itemsOn(selected).sort((a, b) => a.date - b.date)

  return (
    <div className="calendar">
      <div className="calendar__head">
        <strong>{month.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</strong>
        <div>
          <button className="icon-btn" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="chevronLeft" size={18} /></button>
          <button className="icon-btn" aria-label="Next month" onClick={() => shift(1)}><Icon name="chevronRight" size={18} /></button>
        </div>
      </div>
      <div className="calendar__grid">
        {weekdays.map((d, i) => <span key={i} className="calendar__weekday">{d}</span>)}
        {cells.map((day, i) => {
          if (!day) return <span key={`blank-${i}`} />
          const types = [...new Set(itemsOn(day).map((item) => item.type))]
          const classes = ['calendar__day', sameDay(day, selected) && 'is-selected', sameDay(day, today) && 'is-today'].filter(Boolean).join(' ')
          return (
            <button key={i} className={classes} onClick={() => setSelected(day)} aria-label={day.toDateString()}>
              {day.getDate()}
              <span className="calendar__dots">{types.map((t) => <i key={t} className={`dot dot--${t}`} />)}</span>
            </button>
          )
        })}
      </div>
      <div className="calendar__legend">
        <span><i className="dot dot--event" />Events</span>
        <span><i className="dot dot--task" />Deadlines</span>
        <span><i className="dot dot--meeting" />Meetings</span>
      </div>
      <div className="calendar__detail">
        <strong>{selected.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>
        {selectedItems.length === 0 ? (
          <p className="muted">Nothing scheduled.</p>
        ) : (
          <ul>
            {selectedItems.map((item) => (
              <li key={item.id}>
                <i className={`dot dot--${item.type}`} />
                <span>{item.href ? <Link to={item.href}>{item.title}</Link> : item.title}<small>{typeLabel[item.type]} · {formatTime(item.date)}</small></span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
