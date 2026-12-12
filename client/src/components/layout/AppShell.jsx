import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Building2, CalendarDays, LayoutDashboard, LogOut, Menu, PackageSearch, UserRound, X } from 'lucide-react'
import { useAuth } from '../../context/useAuth'

const studentLinks = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/resources', label: 'Browse resources', icon: PackageSearch },
  { to: '/app/bookings', label: 'My bookings', icon: CalendarDays },
  { to: '/app/profile', label: 'My profile', icon: UserRound },
]

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/resources', label: 'Resources', icon: Building2 },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
]

export default function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()
  const links = user?.role === 'admin' ? adminLinks : studentLinks
  const current = links.find((link) => location.pathname.startsWith(link.to))
  const initials = user?.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <div className="app-shell">
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <span className="brand-mark"><Building2 size={21} aria-hidden="true" /></span>
          <span>Resource<span className="brand-mark__accent">Hub</span></span>
          <button type="button" className="sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <div className="sidebar__section-label">Workspace</div>
        <nav className="sidebar__nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__bottom">
          <div className="sidebar__account">
            <span className="avatar">{initials || 'U'}</span>
            <span className="sidebar__account-info"><strong>{user?.name}</strong><small>{user?.role}</small></span>
          </div>
          <button type="button" className="sidebar__logout" onClick={logout}><LogOut size={18} aria-hidden="true" /> Sign out</button>
        </div>
      </aside>
      <div className="app-shell__main">
        <header className="topbar">
          <button type="button" className="topbar__menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
          <div className="topbar__crumb">{current?.label || 'ResourceHub'}</div>
          <div className="topbar__user">
            <span className="topbar__user-name">{user?.name}</span>
            <span className="avatar avatar--small">{initials || 'U'}</span>
          </div>
        </header>
        <main className="page-content">{children || <Outlet />}</main>
      </div>
    </div>
  )
}
