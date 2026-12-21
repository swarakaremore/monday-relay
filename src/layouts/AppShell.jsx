import { useState } from 'react'
import { NavLink, Outlet, useLocation, useMatch } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'
import SiteHeader from '../components/SiteHeader.jsx'
import { NotificationsBell, AvatarMenu } from '../components/TopBarMenus.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { getClub } from '../data/sampleData.js'
import ClubAvatar from '../components/ClubAvatar.jsx'
import { useBrandedClub, useContentAccessFor } from '../features/clubs/ClubStore.jsx'
import { clubPath } from '../auth/navigation.js'

// Pages inside a club. Leads of THAT club also get People and Settings.
const memberPages = [
  { sub: '', label: 'Home', icon: 'home', end: true },
  { sub: 'tasks', label: 'Tasks', icon: 'tasks' },
  { sub: 'calendar', label: 'Calendar', icon: 'events', also: ['events'] },
  { sub: 'resources', label: 'Resources', icon: 'resources' },
  { sub: 'meetings', label: 'Meetings', icon: 'clock' },
  { sub: 'attendance', label: 'Attendance', icon: 'attendance' },
]
const leadPages = [
  { sub: 'members', label: 'People', icon: 'clubs', also: ['departments'] },
  { sub: 'settings', label: 'Settings', icon: 'settings' },
]
// Shown to leads, and to members who were given content permissions.
const contentPage = { sub: 'content', label: 'Content & Branding', icon: 'palette' }
const roleLabel = { lead: 'Lead', member: 'Member' }

// Keep you on the same kind of page when you switch clubs (Tasks stays Tasks) where it exists.
function sameKindOfPage(pathname, clubId, role) {
  const sub = pathname.split('/')[3] || ''
  const allowed = [...memberPages, ...(role === 'lead' ? leadPages : [])]
  const target = sub === 'events' ? 'calendar' : sub
  return allowed.some((p) => p.sub === target) ? `${clubPath(clubId)}${target ? `/${target}` : ''}` : clubPath(clubId)
}

const pageLabel = { '': 'Home', tasks: 'Tasks', calendar: 'Calendar', events: 'Calendar', resources: 'Resources', attendance: 'Attendance', meetings: 'Meetings', content: 'Content & Branding', members: 'People', departments: 'People', settings: 'Settings' }

// "E-Cell › Tasks": where you are, in the top bar.
function crumbsFor(pathname) {
  const [, area, id, sub] = pathname.split('/')
  if (area === 'club') return [getClub(id)?.name || 'Club', pageLabel[sub || ''] || 'Home']
  if (area === 'clubs') return id ? ['Clubs', getClub(id)?.name || 'Club'] : ['Clubs']
  if (area === 'my-clubs') return ['Clubs', 'Mine']
  if (area === 'events') return id ? ['Events', 'Event'] : ['Events']
  if (area === 'registrations') return ['Events', 'My registrations']
  if (area === 'calendar') return ['Events', 'Calendar']
  if (area === 'notifications') return ['Notifications']
  if (area === 'profile') return ['Profile']
  if (area === 'settings') return ['Settings', 'Appearance']
  return []
}

// ONE sidebar for everything: Events, Clubs, and each of your clubs with its own pages.
export default function AppShell() {
  const { isSignedIn, memberships, authMode } = useAuth()
  const { pathname } = useLocation()
  const brandedClub = useBrandedClub()
  const contentAccess = useContentAccessFor()
  const inClub = useMatch('/club/:clubId/*')
  const activeClub = inClub?.params.clubId
  const [menuOpen, setMenuOpen] = useState(false)
  // Desktop rail: remembered between visits. Phones always get the full drawer instead.
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('relay.sidebarCollapsed') === '1' } catch { return false } })
  const toggleCollapsed = () => setCollapsed((c) => { const next = !c; try { localStorage.setItem('relay.sidebarCollapsed', next ? '1' : '0') } catch { /* ignore */ } return next })
  const closeMenu = () => setMenuOpen(false)

  // Visitors who aren't signed in get a simple public page with a header.
  if (!isSignedIn) return (<><SiteHeader /><main className="public-main container"><div className="route" key={pathname}><Outlet /></div></main></>)

  const topLevel = [
    { to: '/events', label: 'Events', icon: 'events', match: ['/events', '/registrations', '/calendar'] },
    { to: '/clubs', label: 'Clubs', icon: 'discover', match: ['/clubs', '/my-clubs'] },
  ]
  const topActive = (item) => item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`))
  const pageActive = (club, page) => {
    const sub = pathname.split('/')[3] || ''
    return page.end ? !sub : sub === page.sub || (page.also || []).includes(sub)
  }

  return (
    <div className={`ws${collapsed ? ' ws--collapsed' : ''}`}>
      <aside className={`ws__side ${menuOpen ? 'is-open' : ''}`}>
        <div className="ws__brand">
          <Logo tone="light" to="/events" size={30} variant={collapsed ? 'mark' : 'full'} />
          <button className="icon-btn ws__collapse" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} data-tip={collapsed ? 'Expand' : undefined}>
            <Icon name="sidebar" size={18} />
          </button>
        </div>
        <nav className="ws__nav" aria-label="Main">
          {topLevel.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={closeMenu} className={`ws__link ${!activeClub && topActive(item) ? 'is-active' : ''}`} data-tip={item.label}>
              <Icon name={item.icon} /><span className="ws__label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        {memberships.length === 0 && (
          <div className="ws__empty">
            <strong>No clubs yet</strong>
            <p>Clubs invite their own members. Browse them to see what each one does.</p>
            <NavLink to="/clubs" onClick={closeMenu}>Find a club</NavLink>
          </div>
        )}
        {memberships.length > 0 && (
          <nav className="ws__nav" aria-label="Your clubs">
            <span className="ws__section">Your clubs</span>
            {memberships.map((m) => {
              const club = brandedClub(m.clubId)
              const open = m.clubId === activeClub
              const pages = [...memberPages, ...(contentAccess(m.clubId).hasAny ? [contentPage] : []), ...(m.role === 'lead' ? leadPages : [])]
              return (
                <div key={m.clubId} className={`ws__clubgroup ${open ? 'is-open' : ''}`}>
                  <NavLink to={open ? clubPath(m.clubId) : sameKindOfPage(pathname, m.clubId, m.role)} end={false} onClick={closeMenu}
                    className="ws__clubrow" aria-current={open ? 'true' : undefined} data-tip={`${club.name} · ${roleLabel[m.role]}`}>
                    <ClubAvatar club={club} />
                    <span className="ws__clubname ws__label">{club.name}</span>
                    <small className="ws__role ws__label">{roleLabel[m.role]}</small>
                  </NavLink>
                  {open && (
                    <div className="ws__pages" aria-label={`${club.name} pages`}>
                      {pages.map((p) => (
                        <NavLink key={p.sub} to={p.sub ? `${clubPath(m.clubId)}/${p.sub}` : clubPath(m.clubId)} onClick={closeMenu}
                          className={`ws__sublink ${pageActive(m.clubId, p) ? 'is-active' : ''}`} data-tip={p.label}>
                          <Icon name={p.icon} size={16} /><span className="ws__label">{p.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
        )}
        <div className="ws__foot"><AvatarMenu variant="sidebar" /></div>
      </aside>
      {menuOpen && <button className="ws__backdrop" aria-label="Close menu" onClick={closeMenu} />}
      <div className="ws__main">
        <header className="ws__top">
          <button className="icon-btn ws__menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbsFor(pathname).map((c, i, all) => <span key={c + i} className={i === all.length - 1 ? 'is-current' : ''}>{c}</span>)}
          </nav>
          {/* Account pages are real when Supabase is connected; everything else is sample data. */}
          {!(authMode === 'supabase' && /^\/(profile|settings)/.test(pathname)) && <span className="ws__badge">Sample data</span>}
          <div className="ws__top-actions"><NotificationsBell /></div>
        </header>
        <main className="ws__content"><div className="route" key={pathname}><Outlet /></div></main>
      </div>
    </div>
  )
}
