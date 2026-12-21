import { useState } from 'react'
import { useClub } from '../features/clubs/ClubStore.jsx'
import { formatLongDate } from '../utils/dates.js'

const isWebUrl = (value) => /^https?:\/\/\S+\.\S+/.test(value)

function ResourceRow({ r, isLead, onRemove, onPin }) {
  return (
    <li className="row">
      <span className="filetype">{r.kind}</span>
      <div className="row__main"><strong>{r.title}</strong><small>Added by {r.by} · {formatLongDate(r.added)}</small></div>
      {r.url ? <a className="btn btn--ghost" href={r.url} target="_blank" rel="noopener noreferrer">Open</a> : <button className="btn btn--ghost" disabled>Open</button>}
      {isLead && <button className="btn btn--ghost" onClick={() => onPin(r)}>{r.pinned ? 'Unpin' : 'Pin'}</button>}
      {isLead && <button className="btn btn--ghost" onClick={() => onRemove(r.id)}>Remove</button>}
    </li>
  )
}

// Folders and a pinned "Start here" shelf. Everyone in the club can read; only leads can add or change.
export default function ResourcesPage() {
  const { resources, isLead, addResource, removeResource, setResources, clubProfile } = useClub()
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [folder, setFolder] = useState('General')
  const [pinned, setPinned] = useState(false)
  const [error, setError] = useState('')
  const text = query.trim().toLowerCase()
  const matching = resources.filter((r) => !text || [r.title, r.folder].some((v) => (v || '').toLowerCase().includes(text)))
  const pinnedItems = matching.filter((r) => r.pinned)
  const folders = [...new Set(matching.filter((r) => !r.pinned).map((r) => r.folder || 'General'))].sort()
  const allFolders = [...new Set(resources.map((r) => r.folder || 'General'))].sort()

  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return setError('Give the resource a title.')
    if (!isWebUrl(url.trim())) return setError('Enter a full link starting with https://')
    addResource({ title: title.trim(), kind: 'Link', url: url.trim(), folder: folder.trim() || 'General', pinned })
    setTitle(''); setUrl(''); setPinned(false); setError('')
  }
  const togglePin = (r) => setResources((list) => list.map((x) => (x.id === r.id ? { ...x, pinned: !x.pinned } : x)))

  return (
    <div className="page">
      <header className="page__head"><h1 className="page__title">Resources</h1><p className="muted">Files and links for {clubProfile.name}. Only club members can see them.</p></header>
      {isLead && (
        <form className="panel form-grid" onSubmit={submit}>
          <h2>Add a link</h2>
          <label className="field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="field"><span>Link</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></label>
          <label className="field"><span>Folder</span><input list="folders" value={folder} onChange={(e) => setFolder(e.target.value)} /></label>
          <datalist id="folders">{allFolders.map((f) => <option key={f} value={f} />)}</datalist>
          <label className="field field--check"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /><span>Pin to “Start here”</span></label>
          <p className="muted field--wide">Uploading files is added once file storage is connected.</p>
          {error && <p className="notice notice--error field--wide" role="alert">{error}</p>}
          <div className="form-actions field--wide"><button type="submit" className="btn btn--primary">Add link</button></div>
        </form>
      )}
      <input type="search" className="filters__search" style={{ maxWidth: 420 }} placeholder="Search resources" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search resources" />
      {matching.length === 0 && <div className="empty"><p>No resources found.</p></div>}
      {pinnedItems.length > 0 && (
        <section className="grid-group"><h2 className="group-head">Start here <span>{pinnedItems.length}</span></h2>
          <ul className="rows rows--pinned">{pinnedItems.map((r) => <ResourceRow key={r.id} r={r} isLead={isLead} onRemove={removeResource} onPin={togglePin} />)}</ul></section>
      )}
      {folders.map((f) => {
        const list = matching.filter((r) => !r.pinned && (r.folder || 'General') === f).sort((a, b) => b.added - a.added)
        return (
          <section key={f} className="grid-group"><h2 className="group-head">{f} <span>{list.length}</span></h2>
            <ul className="rows">{list.map((r) => <ResourceRow key={r.id} r={r} isLead={isLead} onRemove={removeResource} onPin={togglePin} />)}</ul></section>
        )
      })}
    </div>
  )
}
