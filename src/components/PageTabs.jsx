import { NavLink } from 'react-router-dom'

// Tabs under a page title. `items` = [{ to, label, end? }]. Replaces separate sidebar items.
export default function PageTabs({ items, label = 'Sections' }) {
  return (
    <nav className="tabs" aria-label={label}>
      {items.map((t) => <NavLink key={t.to} to={t.to} end={t.end ?? true} className={({ isActive }) => (isActive ? 'is-active' : '')}>{t.label}</NavLink>)}
    </nav>
  )
}
