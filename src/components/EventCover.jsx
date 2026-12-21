import { useState } from 'react'

// Shows the event's poster if the image file exists. Otherwise a designed placeholder built from the
// hosting club's colour and initials, so cards never look empty while posters are still being added.
// `thumb`: show the carousel image (the carousel thumbnail if one was uploaded, otherwise the event cover).
export default function EventCover({ event, club, thumb = false }) {
  const [failed, setFailed] = useState(false)
  const src = thumb ? event.thumbUpload || event.coverUpload || event.cover : event.coverUpload || event.cover
  if (src && !failed) {
    return <img key={src} className="cover img-fade" src={src} alt={`${event.title} poster`} loading="lazy" onError={() => setFailed(true)} />
  }
  return (
    <div className="cover cover--fallback" style={{ '--tone': club.tone }} aria-hidden="true">
      <b className="cover__mark">{club.initials}</b>
      <span className="cover__cat">{event.category}</span>
    </div>
  )
}
