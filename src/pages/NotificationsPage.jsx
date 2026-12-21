import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useNotifications } from '../features/notifications/notifications.jsx'
import { getClub } from '../data/sampleData.js'
import { timeAgo } from '../utils/dates.js'

const iconFor = { task: 'tasks', deadline: 'tasks', event: 'events', registration: 'registrations', resource: 'resources', meeting: 'clock' }

export default function NotificationsPage() {
  const { items, unreadCount, markRead, markAllRead } = useNotifications()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const visible = items.filter((n) => filter === 'all' || !n.read).sort((a, b) => b.time - a.time)

  const open = (n) => { markRead(n.id); navigate(n.link) }

  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Notifications</h1>
          <p className="muted">{unreadCount === 0 ? 'You’re all caught up.' : `${unreadCount} unread`}</p>
        </div>
        <button className="btn btn--ghost" onClick={markAllRead} disabled={unreadCount === 0}>Mark all as read</button>
      </header>

      <div className="chips chips--inline" role="group" aria-label="Show">
        <button className={`chip ${filter === 'all' ? 'is-active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
        <button className={`chip ${filter === 'unread' ? 'is-active' : ''}`} aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>Unread ({unreadCount})</button>
      </div>

      {visible.length === 0 ? (
        <div className="empty"><p>{filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}</p></div>
      ) : (
        <ul className="rows">
          {visible.map((n) => (
            <li key={n.id}>
              <button className={`notif ${n.read ? '' : 'is-unread'}`} onClick={() => open(n)}>
                <span className="notif__icon"><Icon name={iconFor[n.type]} size={18} /></span>
                <span className="notif__text">{n.text}<small>{getClub(n.clubId).name} · {timeAgo(n.time)}</small></span>
                {!n.read && <span className="notif__dot" aria-label="Unread" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
