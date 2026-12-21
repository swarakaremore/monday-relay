import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import EventCover from '../../components/EventCover.jsx'

// Event image carousel. Images that fail to load are dropped; with none left, a plain cover shows.
export default function ImageCarousel({ event, club }) {
  const [failed, setFailed] = useState([])
  const [index, setIndex] = useState(0)
  // An uploaded cover comes first; the event's other photos follow.
  const images = event.coverUpload ? [event.coverUpload, ...event.images.slice(1)] : event.images
  const slides = images.filter((src) => !failed.includes(src))
  const count = slides.length
  const current = Math.min(index, Math.max(count - 1, 0))
  const go = (step) => setIndex((current + step + count) % count)

  const hidden = (
    <div className="carousel__preload" aria-hidden="true">
      {images.map((src) => <img key={src.slice(0, 80)} src={src} alt="" onError={() => setFailed((f) => [...f, src])} />)}
    </div>
  )
  if (count === 0) return <div className="carousel carousel--empty"><EventCover event={{ ...event, cover: null }} club={club} /></div>

  return (
    <div className="carousel" tabIndex={0} aria-roledescription="carousel" aria-label={`${event.title} photos`}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }}>
      {hidden}
      <div className="carousel__track" style={{ transform: `translateX(-${current * 100}%)` }}>
        {slides.map((src, i) => <img key={src.slice(0, 80)} src={src} alt={`${event.title}, photo ${i + 1} of ${count}`} />)}
      </div>
      {count > 1 && (
        <>
          <button className="carousel__btn carousel__btn--prev" aria-label="Previous photo" onClick={() => go(-1)}><Icon name="chevronLeft" /></button>
          <button className="carousel__btn carousel__btn--next" aria-label="Next photo" onClick={() => go(1)}><Icon name="chevronRight" /></button>
          <div className="carousel__dots">
            {slides.map((src, i) => <button key={src} aria-label={`Photo ${i + 1}`} aria-current={i === current} className={i === current ? 'is-active' : ''} onClick={() => setIndex(i)} />)}
          </div>
        </>
      )}
    </div>
  )
}
