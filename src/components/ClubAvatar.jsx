// Club mark: the uploaded logo if there is one, otherwise the club's initials on its colour.
export default function ClubAvatar({ club, size = 'sm' }) {
  return (
    <span className={`avatar avatar--${size}`} style={{ background: club.tone, color: '#fff', overflow: 'hidden' }}>
      {club.logoUpload ? <img src={club.logoUpload} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : club.initials}
    </span>
  )
}
