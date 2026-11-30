import { useState } from "react"
import type { ReactNode } from "react"
import { NavLink, Outlet } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import { ShuttleDialog } from "../components/ShuttleDialog"
import { Icon, type IconName } from "./Icon"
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

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
]

export function AppShell(): ReactNode {
  const { user, logout } = useAuth()
  const { mode, setMode } = useTheme()
  const [showShuttle, setShowShuttle] = useState<boolean>(false)
  const canViewDashboard: boolean =
    user?.role === "ADMIN" || user?.role === "AUDITOR"
  const isAdmin: boolean = user?.role === "ADMIN"

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <nav className="app-nav" aria-label="Primary">
          <NavLink to="/" end>
            <Icon name="map" size={17} />
            Map
          </NavLink>
          <button
            type="button"
            className="nav-button"
            onClick={() => setShowShuttle(true)}
          >
            <Icon name="shuttle" size={17} />
            Shuttle
          </button>
          {canViewDashboard && (
            <NavLink to="/dashboard">
              <Icon name="chart" size={17} />
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/users">
              <Icon name="users" size={17} />
              Users
            </NavLink>
          )}
        </nav>
        <div className="app-actions">
          {user !== null && (
            <span className="user-chip" title={ROLE_DESCRIPTIONS[user.role]}>
              <span className="user-avatar">
                <Icon name="user" size={15} />
              </span>
              <span className="user-name">{user.username}</span>
              <span className={`role-badge ${user.role.toLowerCase()}`}>
                {ROLE_LABELS[user.role]}
              </span>
            </span>
          )}
          <div className="theme-switch" role="group" aria-label="Theme">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={mode === option.value ? "active" : ""}
                aria-pressed={mode === option.value}
                aria-label={`${option.label} theme`}
                title={`${option.label} theme`}
                onClick={() => setMode(option.value)}
              >
                <Icon name={option.icon} size={16} />
                <span>{option.label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="logout-button" onClick={logout}>
            <Icon name="logout" size={16} />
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
