import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useNotifications } from '../features/notifications/notifications.jsx'
import { getClub } from '../data/sampleData.js'
import { timeAgo } from '../utils/dates.js'

const iconFor = { task: 'tasks', deadline: 'tasks', event: 'events', registration: 'registrations', resource: 'resources', meeting: 'clock' }

// Closes a popover when you click outside it or press Escape.
function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  return { open, setOpen, ref }
}

// Bell with the latest notifications. The full list lives on /notifications.
export function NotificationsBell() {
  const { items, unreadCount, markRead, markAllRead } = useNotifications()
  const { open, setOpen, ref } = usePopover()
  const navigate = useNavigate()
  const latest = [...items].sort((a, b) => b.time - a.time).slice(0, 5)
  return (
    <div className="pop" ref={ref}>
      <button className={`icon-btn ${unreadCount > 0 ? 'has-dot' : ''}`} aria-haspopup="dialog" aria-expanded={open}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} onClick={() => setOpen(!open)}><Icon name="notifications" /></button>
      {open && (
        <div className="pop__panel pop__panel--wide" role="dialog" aria-label="Notifications">
          <div className="pop__head"><strong>Notifications</strong><button className="linkbtn" onClick={markAllRead} disabled={unreadCount === 0}>Mark all read</button></div>
          {latest.length === 0 ? <p className="muted pop__empty">You’re all caught up.</p> : (
            <ul className="pop__list">
              {latest.map((n) => (
                <li key={n.id}>
                  <button className={`pop__item ${n.read ? '' : 'is-unread'}`} onClick={() => { markRead(n.id); setOpen(false); navigate(n.link) }}>
                    <span className="notif__icon"><Icon name={iconFor[n.type]} size={16} /></span>
                    <span className="notif__text">{n.text}<small><span className="clubtag">{getClub(n.clubId).name}</span> {timeAgo(n.time)}</small></span>
                    {!n.read && <span className="notif__dot" aria-label="Unread" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link to="/notifications" className="pop__foot" onClick={() => setOpen(false)}>See all notifications</Link>
        </div>
      )}
    </div>
  )
}

// Avatar menu: profile, settings, platform admin (admins only) and sign out.
export function AvatarMenu({ variant = 'top' }) {
  const { user, isPlatformAdmin, signOut, memberships } = useAuth()
  const { open, setOpen, ref } = usePopover()
  const navigate = useNavigate()
  return (
    <div className="pop" ref={ref}>
      {variant === 'sidebar' ? (
        <button className="account" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>
          <span className="avatar avatar--dark">{user.initials}</span>
          <span className="account__text"><strong>{user.name}</strong><small>{user.isPlatformAdmin ? 'Platform admin' : memberships.some((m) => m.role === 'lead') ? 'Student · Lead' : memberships.length ? 'Student · Member' : 'Student'}</small></span>
          <Icon name="chevronDown" size={16} />
        </button>
      ) : (
        <button className="avatar avatar--btn" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>{user.initials}</button>
      )}
      {open && (
        <div className={`pop__panel ${variant === 'sidebar' ? 'pop__panel--up' : ''}`} role="menu">
          <div className="pop__who"><strong>{user.name}</strong><small>{user.email}</small></div>
          <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}>Profile</Link>
          <Link role="menuitem" to="/settings" onClick={() => setOpen(false)}>Settings</Link>
          {isPlatformAdmin && <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>Platform admin area</Link>}
          <button role="menuitem" onClick={async () => { setOpen(false); await signOut(); navigate('/') }}>Sign out</button>
        </div>
      )}
    </div>
  )
}
