import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useEventsStore, useCalendarActions } from '../clubs/ClubStore.jsx'
import { getClub } from '../../data/sampleData.js'
import TimeGrid from './TimeGrid.jsx'
import MonthGrid from './MonthGrid.jsx'
import AgendaView from './AgendaView.jsx'
import EventSheet from './EventSheet.jsx'
import EventDialog, { blankEntry, entryFromItem } from './EventDialog.jsx'
import { CATEGORIES, CATEGORY_COLORS, addDays, addMonths, calendarListFor, startOfDay, startOfWeek } from './calendarModel.js'
import { useCalendarItems } from './useCalendarItems.js'

const views = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['agenda', 'Agenda']]
const fmt = (d, o) => d.toLocaleDateString('en-IN', o)

function heading(view, anchor) {
  if (view === 'day') return fmt(anchor, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  if (view === 'week') {
    const s = startOfWeek(anchor), e = addDays(s, 6)
    return s.getMonth() === e.getMonth() ? `${s.getDate()} – ${fmt(e, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(e, { day: 'numeric', month: 'short', year: 'numeric' })}`
  }
  if (view === 'month') return fmt(anchor, { month: 'long', year: 'numeric' })
  return `From ${fmt(anchor, { day: 'numeric', month: 'long' })}`
}

// One calendar for everything. `scope` = the clubs it covers; `leadClubIds` = clubs the viewer may create in.
export default function CalendarApp({ scope, leadClubIds = [] }) {
  const { isSignedIn } = useAuth()
  const { events, addEvent, updateEvent, removeEvent } = useEventsStore()
  const { addEntry, updateEntry, removeEntry } = useCalendarActions()

  const [view, setView] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 700 ? 'day' : 'week'))
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()))
  const [hiddenCals, setHiddenCals] = useState(new Set())
  const [hiddenCats, setHiddenCats] = useState(new Set())
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const canCreate = leadClubIds.length > 0

  // Fit the calendar to the space left under whatever sits above it (navbar, page title, tabs). We measure the real
  // top of the element instead of guessing a header height, so it stays right if those change. CSS only uses --cal-h
  // on wide screens; small screens keep a natural, scrollable layout.
  const rootRef = useRef(null)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return undefined
    const fit = () => {
      const parentStyle = getComputedStyle(el.closest('.ws__content, .public-main') || el.parentElement)
      const bottomPad = parseFloat(parentStyle.paddingBottom) || 0
      const top = el.getBoundingClientRect().top
      el.style.setProperty('--cal-h', `${Math.max(420, Math.floor(window.innerHeight - top - bottomPad))}px`)
    }
    fit()
    window.addEventListener('resize', fit)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(document.body)
    return () => { window.removeEventListener('resize', fit); ro?.disconnect() }
  }, [])

  const all = useCalendarItems(scope)
  const text = query.trim().toLowerCase()
  const items = all.filter((i) => !hiddenCals.has(i.calendarId) && !hiddenCats.has(i.category) && (!text || `${i.title} ${getClub(i.clubId)?.name}`.toLowerCase().includes(text)))
  const selected = all.find((i) => i.id === selectedId) || null
  useEffect(() => { if (selectedId && !selected) setSelectedId(null) }, [selectedId, selected])

  const lists = calendarListFor(scope, isSignedIn)
  const toggle = (set, setSet, id) => { const next = new Set(set); next.has(id) ? next.delete(id) : next.add(id); setSet(next) }
  const step = (dir) => setAnchor((a) => (view === 'day' ? addDays(a, dir) : view === 'week' ? addDays(a, 7 * dir) : view === 'month' ? addMonths(a, dir) : addDays(a, 30 * dir)))
  const openCreate = (date) => canCreate && setDialog({ mode: 'create', initial: blankEntry(leadClubIds[0], date || new Date(Math.ceil(Date.now() / 1800000) * 1800000)) })
  const select = (item) => setSelectedId(item.id)

  const save = (v) => {
    if (dialog.mode === 'create') {
      if (v.kind === 'event') addEvent(v.clubId, { title: v.title, category: v.category, start: v.start, hours: v.allDay ? 24 : (v.end - v.start) / 3600000, venue: v.location || 'To be announced', capacity: Number(v.capacity), description: v.description, allDay: v.allDay })
      else addEntry(v.clubId, { kind: v.kind, title: v.title, date: v.start, end: v.end, allDay: v.allDay, location: v.location, description: v.description, repeat: v.repeat })
    } else {
      const it = dialog.item
      if (it.kind === 'event') updateEvent(it.sourceId, { title: v.title, category: v.category, start: v.start, hours: v.allDay ? 24 : (v.end - v.start) / 3600000, venue: v.location || 'To be announced', capacity: Number(v.capacity), description: v.description, allDay: v.allDay })
      else updateEntry(it.clubId, it.sourceId, { title: v.title, date: v.start, end: v.end, allDay: v.allDay, location: v.location, description: v.description, repeat: v.repeat })
    }
    setDialog(null)
  }
  const remove = (it) => { it.kind === 'event' ? removeEvent(it.sourceId) : removeEntry(it.clubId, it.sourceId); setSelectedId(null) }

  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i))
  const check = (id, label, color, set, setSet) => (
    <label key={id} className="cal-check"><input type="checkbox" checked={!set.has(id)} onChange={() => toggle(set, setSet, id)} /><i style={{ background: color }} />{label}</label>
  )
  const catColor = CATEGORY_COLORS

  return (
    <div className="cal" ref={rootRef}>
      <section className="cal__main" aria-label="Calendar">
        <div className="cal-toolbar">
          <div className="cal-toolbar__nav">
            <button className="btn btn--ghost btn--sm" onClick={() => setAnchor(startOfDay(new Date()))}>Today</button>
            <button className="icon-btn icon-btn--sm" aria-label="Previous" onClick={() => step(-1)}><Icon name="chevronLeft" size={18} /></button>
            <button className="icon-btn icon-btn--sm" aria-label="Next" onClick={() => step(1)}><Icon name="chevronRight" size={18} /></button>
            <h2 className="cal-title" aria-live="polite">{heading(view, anchor)}</h2>
          </div>
          <div className="cal-toolbar__right">
            <details className="cal-filters">
              <summary className="btn btn--ghost btn--sm">Filters{hiddenCals.size + hiddenCats.size > 0 ? ` (${hiddenCals.size + hiddenCats.size} hidden)` : ''}</summary>
              <div className="pop__panel cal-filters__panel">
                {lists.mine.length > 0 && <fieldset><legend>My calendars</legend>{lists.mine.map((c) => check(c.id, c.label, '#122D46', hiddenCals, setHiddenCals))}</fieldset>}
                <fieldset><legend>{scope.length > 1 ? 'Club calendars' : 'Club'}</legend>{lists.clubs.map((c) => check(c.id, c.label, c.color, hiddenCals, setHiddenCals))}</fieldset>
                <fieldset><legend>Categories</legend>{Object.entries(CATEGORIES).map(([id, c]) => check(id, c.label, catColor[id], hiddenCats, setHiddenCats))}</fieldset>
              </div>
            </details>
            <input type="search" className="cal-search" placeholder="Search" aria-label="Search calendar" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="seg" role="group" aria-label="View">
              {views.map(([id, label]) => <button key={id} className={view === id ? 'is-active' : ''} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
            </div>
            {canCreate && <button className="btn btn--primary btn--sm" onClick={() => openCreate()}>Create</button>}
          </div>
        </div>
        <div className="cal__view">
          {view === 'day' && <TimeGrid days={[anchor]} items={items} canCreate={canCreate} onCreate={openCreate} onSelect={select} selectedId={selectedId} />}
          {view === 'week' && <TimeGrid days={week} items={items} canCreate={canCreate} onCreate={openCreate} onSelect={select} selectedId={selectedId} />}
          {view === 'month' && <MonthGrid anchor={anchor} items={items} canCreate={canCreate} onCreate={openCreate} onSelect={select} onOpenDay={(d) => { setAnchor(d); setView('day') }} />}
          {view === 'agenda' && <AgendaView anchor={anchor} items={items} onSelect={select} />}
          {selected && <EventSheet item={selected} onClose={() => setSelectedId(null)} onEdit={(it) => setDialog({ mode: 'edit', item: it, initial: entryFromItem(it) })} onDelete={remove} />}
        </div>
      </section>
      {dialog && <EventDialog mode={dialog.mode} initial={dialog.initial} leadClubIds={leadClubIds} onSave={save} onClose={() => setDialog(null)} />}
    </div>
  )
}
