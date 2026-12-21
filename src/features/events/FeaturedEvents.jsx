import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import EventCover from '../../components/EventCover.jsx'
import { getClub } from '../../data/sampleData.js'
import { formatLongDate, formatTime } from '../../utils/dates.js'

const INTERVAL = 6000

// Horizontal landscape (16:9) carousel for the public Events page. A native scroll-snap track, so touch
// swiping works for free; arrows, dots and the auto-advance all drive the same scrolling.
// `events` must already be published, public and upcoming. Nothing is invented here.
export default function FeaturedEvents({ events }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = events.length

  const goTo = useCallback((i) => {
    const el = track.current
    if (!el || !el.children.length) return
    const next = (i + count) % count
    el.scrollTo({ left: el.children[next].offsetLeft - el.offsetLeft, behavior: 'smooth' })
    setIndex(next)
  }, [count])

  // Keep the dots right when the user swipes or drags the track.
  const onScroll = () => {
    const el = track.current
    if (!el) return
    const slides = [...el.children]
    const left = el.scrollLeft + el.offsetLeft
    setIndex(slides.reduce((best, s, i) => (Math.abs(s.offsetLeft - left) < Math.abs(slides[best].offsetLeft - left) ? i : best), 0))
  }

  useEffect(() => {
    if (paused || count < 2) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = setTimeout(() => goTo(index + 1), INTERVAL)
    return () => clearTimeout(t)
  }, [index, paused, count, goTo])

  if (count === 0) return null
  return (
    <section className="feat" aria-roledescription="carousel" aria-label="Featured upcoming events"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="feat__viewport">
        <ul className="feat__track" ref={track} onScroll={onScroll}>
          {events.map((e, i) => {
            const club = getClub(e.clubId)
            return (
              <li key={e.id} className={`feat__slide${i === index ? ' is-current' : ''}`} aria-roledescription="slide" aria-label={`${i + 1} of ${count}`}>
                <div className="feat__media"><EventCover event={e} club={club} thumb /></div>
                <div className="feat__shade" />
                <div className="feat__text">
                  <span className="feat__meta">{club.name} · {e.category}</span>
                  <h3><Link to={`/events/${e.id}`} className="feat__link">{e.title}</Link></h3>
                  <p>{formatLongDate(e.start)} · {formatTime(e.start)}{e.venue ? ` · ${e.venue}` : ''}</p>
                  <span className="feat__cta">Register <Icon name="chevronRight" size={14} /></span>
                </div>
              </li>
            )
          })}
        </ul>
        {count > 1 && (
          <>
            <button className="feat__nav feat__nav--prev" aria-label="Previous event" onClick={() => goTo(index - 1)}><Icon name="chevronLeft" size={18} /></button>
            <button className="feat__nav feat__nav--next" aria-label="Next event" onClick={() => goTo(index + 1)}><Icon name="chevronRight" size={18} /></button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="feat__dots" role="tablist" aria-label="Choose event">
          {events.map((e, i) => <button key={e.id} role="tab" aria-selected={i === index} aria-label={`Show ${e.title}`} className={i === index ? 'is-active' : ''} onClick={() => goTo(i)} />)}
        </div>
      )}
    </section>
  )
}
