import { useState } from 'react'
import { Link } from 'react-router-dom'
import ClubCover from '../components/ClubCover.jsx'
import EventCover from '../components/EventCover.jsx'
import { useClub, useContentActions } from '../features/clubs/ClubStore.jsx'
import ImageEditor from '../features/content/ImageEditor.jsx'
import { imageSpecs } from '../features/content/imageSpecs.js'
import { formatLongDate } from '../utils/dates.js'

const permissionLabels = { branding: 'Workspace branding', 'event-visuals': 'Event visuals' }

// Club identity, workspace cover, event visuals and who may edit them. What each person sees depends on what they
// were granted. The same rules are enforced by the database later (see supabase/migrations/…_meetings_content.sql).
export default function ContentBrandingPage() {
  const { clubId, club, base, events, members } = useClub()
  const { content, access, setClubBranding, setEventVisual, grant, revoke } = useContentActions(clubId)
  const [editor, setEditor] = useState(null) // { kind, event? }
  const [identity, setIdentity] = useState({ name: club.name, description: club.description })
  const [message, setMessage] = useState({ tone: '', text: '' })
  const brand = content.clubs[clubId] || {}

  if (!access.hasAny) return <div className="page"><h1 className="page__title">Content &amp; Branding</h1><p className="muted">You don’t have access to edit {club.name}’s content. Ask a lead to grant it.</p><Link to={base} className="btn btn--ghost" style={{ justifySelf: 'start' }}>Back to Home</Link></div>
  const say = (result, ok) => setMessage(result.ok ? { tone: 'ok', text: ok } : { tone: 'error', text: result.error })
  const editableEvents = events.filter((e) => access.canEditEvent(e.id))

  const saveIdentity = (e) => {
    e.preventDefault()
    if (!identity.name.trim()) return setMessage({ tone: 'error', text: 'The club needs a name.' })
    say(setClubBranding({ name: identity.name.trim(), description: identity.description.trim() }), 'Club identity saved.')
  }

  return (
    <div className="page cb">
      <header className="page__head">
        <h1 className="page__title">Content &amp; Branding</h1>
        <p className="muted">{access.isAdmin ? 'Manage how your club looks in Relay, and who can change it.' : 'You can edit the parts of {club} you’ve been given access to.'.replace('{club}', club.name)}</p>
      </header>
      {message.text && <p className={`notice ${message.tone === 'ok' ? 'notice--ok' : 'notice--error'}`} role={message.tone === 'ok' ? 'status' : 'alert'}>{message.text}</p>}

      {access.canBrand && (
        <section className="cb__section" aria-labelledby="cb-identity">
          <header><h2 id="cb-identity">Club identity</h2><p className="muted">Name, logo and description shown across your club’s pages.</p></header>
          <form className="cb__card cb__identity" onSubmit={saveIdentity}>
            <div>
              <div className="cb__logo" style={{ background: club.tone }}>{club.logoUpload ? <img src={club.logoUpload} alt={`${club.name} logo`} /> : club.initials}</div>
              <button type="button" className="btn btn--ghost" style={{ marginTop: 'var(--space-2)' }} onClick={() => setEditor({ kind: 'logo' })}>{club.logoUpload ? 'Replace logo' : 'Upload logo'}</button>
            </div>
            <div className="cb__fields">
              <label className="field"><span>Club name</span><input value={identity.name} onChange={(e) => setIdentity({ ...identity, name: e.target.value })} /></label>
              <label className="field"><span>Description</span><textarea value={identity.description} onChange={(e) => setIdentity({ ...identity, description: e.target.value })} /></label>
              <div><button className="btn btn--primary" type="submit">Save identity</button></div>
            </div>
          </form>
        </section>
      )}

      {access.canBrand && (
        <section className="cb__section" aria-labelledby="cb-cover">
          <header><h2 id="cb-cover">Workspace appearance</h2><p className="muted">The cover at the top of {club.name}’s Home page. Changing it doesn’t change any event image.</p></header>
          <div className="cb__cover">
            <ClubCover club={club} />
            <div className="cb__editbtn"><button className="btn btn--primary" onClick={() => setEditor({ kind: 'workspaceCover' })}>{brand.cover ? 'Replace cover' : 'Upload cover'}</button></div>
          </div>
        </section>
      )}

      <section className="cb__section" aria-labelledby="cb-events">
        <header><h2 id="cb-events">Event visuals</h2><p className="muted">Each event has its own cover. The public carousel uses the cover unless you add a separate thumbnail.</p></header>
        {editableEvents.length === 0 ? <div className="empty"><p>{events.length === 0 ? 'This club has no events yet.' : 'You haven’t been given access to any events.'}</p></div> : (
          <ul className="cb__events">
            {editableEvents.map((e) => {
              const v = content.events[e.id] || {}
              return (
                <li key={e.id} className="cb__event">
                  <div className="cb__thumb"><EventCover event={e} club={club} /></div>
                  <div>
                    <h3>{e.title}<span className={`cb__tag ${e.published ? 'cb__tag--live' : ''}`}>{e.published ? 'Published' : 'Draft'}</span></h3>
                    <small>{formatLongDate(e.start)} · {e.published ? (v.thumb ? 'Carousel: custom thumbnail' : 'Carousel: uses the event cover') : 'Not in the public carousel until published'}</small>
                  </div>
                  <div className="cb__event-actions">
                    <button className="btn btn--ghost btn--sm" onClick={() => setEditor({ kind: 'eventCover', event: e })}>{v.cover ? 'Replace cover' : 'Upload cover'}</button>
                    <button className="btn btn--ghost btn--sm" onClick={() => setEditor({ kind: 'eventThumb', event: e })}>{v.thumb ? 'Replace thumbnail' : 'Add thumbnail'}</button>
                    {v.thumb && <button className="btn btn--ghost btn--sm" onClick={() => say(setEventVisual(e.id, { thumb: null }), 'Thumbnail removed. The carousel now uses the event cover.')}>Remove thumbnail</button>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {access.canManagePermissions && (
        <PermissionsSection clubId={clubId} members={members} events={events} permissions={content.permissions.filter((p) => p.clubId === clubId)} grant={grant} revoke={revoke} say={say} />
      )}

      {!access.isAdmin && <p className="muted">Only leads of {club.name} can change who has access. <Link to={`${base}`}>Back to Home</Link></p>}

      {editor && <EditorFor editor={editor} club={club} brand={brand} content={content} onClose={() => setEditor(null)} setClubBranding={setClubBranding} setEventVisual={setEventVisual} />}
    </div>
  )
}

function EditorFor({ editor, club, brand, content, onClose, setClubBranding, setEventVisual }) {
  const { kind, event } = editor
  const v = event ? content.events[event.id] || {} : {}
  const config = {
    logo: { title: 'Club logo', current: brand.logo, custom: Boolean(brand.logo), save: (d) => setClubBranding({ logo: d }), reset: () => setClubBranding({ logo: null }), round: true },
    workspaceCover: { title: 'Workspace cover', current: brand.cover || club.cover, custom: Boolean(brand.cover), save: (d) => setClubBranding({ cover: d }), reset: () => setClubBranding({ cover: null }) },
    eventCover: { title: `Event cover: ${event?.title}`, current: v.cover || event?.cover, custom: Boolean(v.cover), save: (d) => setEventVisual(event.id, { cover: d }), reset: () => setEventVisual(event.id, { cover: null }) },
    eventThumb: { title: `Carousel thumbnail: ${event?.title}`, current: v.thumb || v.cover || event?.cover, custom: Boolean(v.thumb), save: (d) => setEventVisual(event.id, { thumb: d }), reset: () => setEventVisual(event.id, { thumb: null }) },
  }[kind]
  return <ImageEditor spec={imageSpecs[kind]} title={config.title} currentSrc={config.current} hasCustom={config.custom} round={config.round} onSave={config.save} onReset={config.reset} onClose={onClose} />
}

function PermissionsSection({ clubId, members, events, permissions, grant, revoke, say }) {
  const [memberId, setMemberId] = useState('')
  const [type, setType] = useState('branding')
  const [all, setAll] = useState(true)
  const [picked, setPicked] = useState([])
  const nameOf = (id) => members.find((m) => m.id === id)?.name || 'Former member'
  const candidates = members.filter((m) => m.status === 'Active')
  const submit = (e) => {
    e.preventDefault()
    if (!memberId) return say({ ok: false, error: 'Choose a member.' })
    if (type === 'event-visuals' && !all && picked.length === 0) return say({ ok: false, error: 'Choose at least one event, or select all events.' })
    say(grant(memberId, type, type === 'event-visuals' && !all ? picked : 'all'), `Access granted to ${nameOf(memberId)}.`)
    setMemberId('')
  }
  return (
    <section className="cb__section" aria-labelledby="cb-perms">
      <header><h2 id="cb-perms">Content permissions</h2><p className="muted">Leads can edit everything. Give other members only what they need. Workspace branding and event visuals are separate.</p></header>
      <div className="cb__card">
        {permissions.length === 0 ? <p className="muted">No one else has access yet.</p> : (
          <ul className="cb__perms">
            {permissions.map((p) => (
              <li key={p.id} className="cb__perm">
                <span><strong>{nameOf(p.memberId)}</strong> · {permissionLabels[p.type]}{p.type === 'event-visuals' ? ` · ${p.scope === 'all' ? 'all events' : p.scope.map((id) => events.find((e) => e.id === id)?.title || id).join(', ')}` : ''}<br /><small className="muted">Granted by {p.grantedBy}</small></span>
                <button className="btn btn--ghost btn--sm" onClick={() => say(revoke(p.id), 'Access removed.')}>Revoke</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form className="cb__card cb__grant" onSubmit={submit} aria-label="Grant access">
        <label>Member<select value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Choose…</option>{candidates.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        <label>Can edit<select value={type} onChange={(e) => setType(e.target.value)}><option value="branding">Workspace branding</option><option value="event-visuals">Event visuals</option></select></label>
        <span />
        <button className="btn btn--primary" type="submit">Grant access</button>
        {type === 'event-visuals' && (
          <div className="cb__scope">
            <label><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> All events</label>
            {!all && events.map((e) => (
              <label key={e.id}><input type="checkbox" checked={picked.includes(e.id)} onChange={(ev) => setPicked(ev.target.checked ? [...picked, e.id] : picked.filter((x) => x !== e.id))} /> {e.title}</label>
            ))}
          </div>
        )}
      </form>
    </section>
  )
}
