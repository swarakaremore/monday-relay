import { useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'

// Platform admin area: manages the college-level platform (clubs and their first leads).
const adminUser = { name: 'Platform Admin', initials: 'PA' }

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  return (
    <div className="ws">
      <aside className={`ws__side ${menuOpen ? 'is-open' : ''}`}>
        <Logo tone="light" to="/admin" />
        <div className="ws__switcher"><span>College</span><strong>JSPM RSCOE Tathawade</strong></div>
        <nav className="ws__nav" aria-label="Platform admin">
          <NavLink to="/admin" end onClick={closeMenu} className={({ isActive }) => `ws__link ${isActive ? 'is-active' : ''}`}>
            <Icon name="clubs" /><span className="ws__label">Clubs</span>
          </NavLink>
        </nav>
        <Link to="/events" className="ws__switch" onClick={closeMenu}>‹ Back to Events</Link>
        <div className="ws__user">
          <span className="avatar avatar--dark">{adminUser.initials}</span>
          <div><strong>{adminUser.name}</strong><span>JSPM RSCOE</span></div>
        </div>
      </aside>
      {menuOpen && <button className="ws__backdrop" aria-label="Close menu" onClick={closeMenu} />}
      <div className="ws__main">
        <header className="ws__top">
          <button className="icon-btn ws__menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
          <span className="ws__badge">Sample data</span>
        </header>
        <main className="ws__content"><Outlet /></main>
      </div>
    </div>
  )
}
