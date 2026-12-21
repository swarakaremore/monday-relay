import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

export default function SiteHeader({ landing = false }) {
  const { isSignedIn } = useAuth()
  const { hash } = useLocation()
  return (
    <header className={`site-header${landing ? ' site-header--landing' : ''}`}>
      <div className="container site-header__inner">
        <Logo to="/" />
        <nav className="site-header__nav" aria-label="Primary">
          <NavLink to="/events" className={({ isActive }) => `site-header__link${isActive ? ' is-active' : ''}`}>Events</NavLink>
          <NavLink to="/clubs" className={({ isActive }) => `site-header__link${isActive ? ' is-active' : ''}`}>Discover Clubs</NavLink>
          {landing && <a href="#how-it-works" className={`site-header__link${hash === '#how-it-works' ? ' is-active' : ''}`} aria-current={hash === '#how-it-works' ? 'location' : undefined}>How it works</a>}
        </nav>
        <div className="site-header__actions">
          {isSignedIn ? <Link to="/events" className="btn btn--primary">Open Relay</Link> : (
            <>
              <Link to="/login" className="btn btn--ghost">Log in</Link>
              <Link to="/signup" className="btn btn--primary">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
