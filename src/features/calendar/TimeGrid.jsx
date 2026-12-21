import { useEffect, useRef, useState } from 'react'
import { addDays, isSameDay, itemsOnDay, layoutDay, minutesOfDay, startOfDay } from './calendarModel.js'
import { formatTime } from '../../utils/dates.js'

export const HOUR = 52
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`

// Day and Week views: hourly rows, items placed by their real start and end, overlaps side by side.
export default function TimeGrid({ days, items, canCreate, onCreate, onSelect, selectedId }) {
  const scroller = useRef(null)
  const [now, setNow] = useState(new Date())
  const [hover, setHover] = useState(null)
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t) }, [])

  const columns = days.map((day) => {
    const all = itemsOnDay(items, day)
    const dayStart = startOfDay(day), dayEnd = addDays(dayStart, 1)
    const timed = all.filter((i) => !i.allDay).map((i) => ({ ...i, start: i.start < dayStart ? dayStart : i.start, end: i.end > dayEnd ? dayEnd : i.end, original: i }))
    return { day, allDay: all.filter((i) => i.allDay), placed: layoutDay(timed) }
  })
  // Open on the first thing happening (an hour before it), or 8 AM when the period is empty.
  const earliest = Math.min(...columns.flatMap((c) => c.placed.map((p) => minutesOfDay(new Date(p.start)))), 24 * 60)
  const firstKey = `${days[0].getTime()}-${days.length}-${earliest}`
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = earliest >= 24 * 60 ? 7.5 * HOUR : Math.max(0, (earliest / 60 - 1) * HOUR)
  }, [firstKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const slotAt = (e, day) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return Math.max(0, Math.min(23.5 * 60, Math.floor(((e.clientY - rect.top) / HOUR) * 2) * 30))
  }
  const create = (e, day) => {
    if (!canCreate) return
    const minutes = slotAt(e, day)
    const d = startOfDay(day); d.setMinutes(minutes)
    onCreate(d)
  }
  const template = { gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }
  return (
    <div className="tg" style={{ '--cols': days.length }}>
      <div className="tg__inner">
        <div className="tg__head" style={template}>
          <span />
          {days.map((d) => (
            <div key={d.toISOString()} className={`tg__dayhead ${isSameDay(d, now) ? 'is-today' : ''}`}>
              <small>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</small>
              <strong aria-label={d.toDateString()}>{d.getDate()}</strong>
            </div>
          ))}
        </div>
        {columns.some((c) => c.allDay.length > 0) && (
          <div className="tg__allday" style={template}>
            <span className="tg__gutter-label">All day</span>
            {columns.map((c) => (
              <div key={c.day.toISOString()} className="tg__allcell">
                {c.allDay.map((i) => (
                  <button key={i.id} className={`cal-ev cal-ev--${i.category} cal-ev--chip ${selectedId === i.id ? 'is-selected' : ''}`} onClick={() => onSelect(i)}>{i.title}</button>
                ))}
              </div>
            ))}
          </div>
        )}
        <div className="tg__scroll" ref={scroller}>
          <div className="tg__body" style={{ ...template, height: 24 * HOUR }}>
            <div className="tg__gutter">
              {Array.from({ length: 24 }, (_, h) => <span key={h} style={{ top: h * HOUR }}>{h === 0 ? '' : hourLabel(h)}</span>)}
            </div>
            {columns.map((c, ci) => (
              <div key={c.day.toISOString()} className={`tg__col ${canCreate ? 'is-creatable' : ''} ${isSameDay(c.day, now) ? 'is-today' : ''}`}
                data-testid={`col-${ci}`}
                onMouseMove={(e) => canCreate && setHover({ ci, minutes: slotAt(e, c.day) })} onMouseLeave={() => setHover(null)}
                onClick={(e) => create(e, c.day)}>
                {Array.from({ length: 24 }, (_, h) => <i key={h} className="tg__line" style={{ top: h * HOUR }} />)}
                {hover && hover.ci === ci && <div className="tg__hover" style={{ top: (hover.minutes / 60) * HOUR, height: HOUR / 2 }} aria-hidden="true">+</div>}
                {c.placed.map(({ item, col, cols, start, end }) => {
                  const s = new Date(start), e = new Date(end)
                  const top = (minutesOfDay(s) / 60) * HOUR
                  const height = Math.max(((e - s) / 3600000) * HOUR, HOUR / 2) - 2
                  const original = item.original
                  return (
                    <button key={original.id} className={`cal-ev cal-ev--${original.category} ${selectedId === original.id ? 'is-selected' : ''}`}
                      style={{ top, height, left: `calc(${(col / cols) * 100}% + 1px)`, width: `calc(${100 / cols}% - 3px)` }}
                      onClick={(ev) => { ev.stopPropagation(); onSelect(original) }}>
                      <strong>{original.title}</strong>
                      {height >= 36 && <span>{formatTime(original.start)} – {formatTime(original.end)}</span>}
                    </button>
                  )
                })}
                {isSameDay(c.day, now) && <div className="tg__now" style={{ top: (minutesOfDay(now) / 60) * HOUR }} data-testid="now-line"><i /></div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
