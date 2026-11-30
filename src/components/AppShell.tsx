import { useState } from "react"
import type { ReactNode } from "react"
import { NavLink, Outlet } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import { ShuttleDialog } from "../components/ShuttleDialog"
import { useTheme } from "../theme/ThemeContext"
import type { ThemeMode } from "../theme/ThemeContext"
import type { Role } from "../types"
import "./AppShell.css"

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  AUDITOR: "Auditor",
  TECHNICIAN: "Technician",
}

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Admin: full access — load/unload, dashboard, and user management.",
  AUDITOR: "Auditor: read-only — view the map, shuttle, and dashboard.",
  TECHNICIAN: "Technician: load and unload pallets.",
}

export function AppShell(): ReactNode {
  const { user, logout } = useAuth()
  const { mode, setMode } = useTheme()
  const [showShuttle, setShowShuttle] = useState<boolean>(false)
  const canViewDashboard: boolean =
    user?.role === "ADMIN" || user?.role === "AUDITOR"
  const isAdmin: boolean = user?.role === "ADMIN"

  function handleThemeChange(value: string): void {
    setMode(value as ThemeMode)
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <nav className="app-nav" aria-label="Primary">
          <NavLink to="/" end>
            Map
          </NavLink>
          <button
            type="button"
            className="nav-button"
            onClick={() => setShowShuttle(true)}
          >
            Shuttle
          </button>
          {canViewDashboard && <NavLink to="/dashboard">Dashboard</NavLink>}
          {isAdmin && <NavLink to="/users">Users</NavLink>}
        </nav>
        <div className="app-actions">
          {user !== null && (
            <span className="user-chip" title={ROLE_DESCRIPTIONS[user.role]}>
              <span className="user-name">{user.username}</span>
              <span className={`role-badge ${user.role.toLowerCase()}`}>
                {ROLE_LABELS[user.role]}
              </span>
            </span>
          )}
          <select
            value={mode}
            onChange={(event) => handleThemeChange(event.target.value)}
            aria-label="Theme"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <button type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="app-main" id="main-content">
        <Outlet />
      </main>
      {showShuttle && <ShuttleDialog onClose={() => setShowShuttle(false)} />}
    </div>
  )
}
