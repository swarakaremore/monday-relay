import { useState } from 'react'

// Wide landscape club cover. Uses the club's own photo (public/images/clubs/<club-id>.jpg). If there is no
// photo yet, shows a quiet branded fallback in the club's colour, never a broken image or someone else's photo.
export default function ClubCover({ club }) {
  const [failed, setFailed] = useState(false)
  const src = club.coverUpload || club.cover
  const showPhoto = src && !failed
  return (
    <div className="clubcover" style={{ '--tone': club.tone }}>
      {showPhoto
        ? <img key={src} className="img-fade" src={src} alt={`${club.name} cover`} onError={() => setFailed(true)} />
        : (
          <div className="clubcover__fallback" role="img" aria-label={`${club.name} cover placeholder`}>
            <b aria-hidden="true">{club.initials}</b>
            <span>{club.name}</span>
          </div>
        )}
    </div>
  )
}
