import { Link, Outlet } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'

// Persistent split-screen frame for /login, /signup and /forgot-password. It is a layout route, so moving between
// the three only swaps the form side (with a short transition); the brand panel stays put and keeps moving.
// Authentication itself is unchanged: real Supabase auth is wired up in Phase 5.
export function AuthLayout() {
  return (
    <div className="auth2">
      <BrandPanel />
      <main className="auth2__form"><Outlet /></main>
    </div>
  )
}

// Left panel: light, editorial. Logo, serif headline, one line of copy and three product pillars, over very faint
// Relay-mark tiles. Purely informational; the faint tiles are decorative and hidden from assistive tech.
function BrandPanel() {
  return (
    <aside className="auth2__brand" aria-label="About Relay">
      <div className="auth2__art" aria-hidden="true"><i className="shape shape--a" /><i className="shape shape--b" /></div>
      <div className="auth2__brandtop"><Logo size={34} /></div>
      <div className="auth2__pitch">
        <h2>Everything happening on campus, in <em>one</em> place.</h2>
        <p>Your clubs, events, people and plans.<br />All connected through Relay.</p>
      </div>
      <ul className="auth2__pillars">
        <li><Icon name="events" size={22} /><span>Events</span></li>
        <li><Icon name="clubs" size={22} /><span>Clubs</span></li>
        <li><Icon name="attendance" size={22} /><span>Attendance</span></li>
      </ul>
    </aside>
  )
}

// Right panel content. `key` on the body lets the transition replay when the page changes.
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth2__card">
      <p className="auth2__eyebrow">JSPM RSCOE <i aria-hidden="true">•</i> Club platform</p>
      <div className="auth2__body">
        <h1 className="auth2__title">{title}</h1>
        {subtitle && <p className="auth2__sub">{subtitle}</p>}
        {children}
        <p className="auth2__footer">{footer}</p>
      </div>
      <p className="auth2__legal"><Link to="/">← Back to home</Link></p>
    </div>
  )
}
