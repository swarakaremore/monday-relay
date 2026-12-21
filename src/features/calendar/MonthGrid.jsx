import { isSameDay, itemsOnDay, monthGrid } from './calendarModel.js'
import { formatTime } from '../../utils/dates.js'

const MAX = 3

// Month view: compact chips, several per day, "+N more" when a day is crowded.
export default function MonthGrid({ anchor, items, canCreate, onCreate, onSelect, onOpenDay }) {
  const today = new Date()
  const days = monthGrid(anchor)
  return (
    <div className="mg">
      <div className="mg__dow">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="mg__grid">
        {days.map((day) => {
          const list = itemsOnDay(items, day)
          const extra = list.length - MAX
          return (
            <div key={day.toISOString()} className={`mg__cell ${day.getMonth() !== anchor.getMonth() ? 'is-out' : ''} ${isSameDay(day, today) ? 'is-today' : ''}`}>
              <div className="mg__top">
                <button className="mg__num" aria-label={`Open ${day.toDateString()}`} onClick={() => onOpenDay(day)}>{day.getDate()}</button>
                {canCreate && <button className="mg__add" aria-label={`Create on ${day.toDateString()}`} onClick={() => { const d = new Date(day); d.setHours(10, 0, 0, 0); onCreate(d) }}>+</button>}
              </div>
              {list.slice(0, MAX).map((i) => (
                <button key={i.id} className={`cal-ev cal-ev--${i.category} cal-ev--chip`} onClick={() => onSelect(i)}>
                  {!i.allDay && <b>{formatTime(i.start).replace(' ', '').toLowerCase()}</b>}{i.title}
                </button>
              ))}
              {extra > 0 && <button className="mg__more" onClick={() => onOpenDay(day)}>+{extra} more</button>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
