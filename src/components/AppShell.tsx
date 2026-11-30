import { useState } from "react"
import type { ReactNode } from "react"
import { NavLink, Outlet } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import { ShuttleDialog } from "../components/ShuttleDialog"
import { useTheme } from "../theme/ThemeContext"
import type { ThemeMode } from "../theme/ThemeContext"
import "./AppShell.css"

export function AppShell(): ReactNode {
  const { user, logout } = useAuth()
  const { mode, setMode } = useTheme()
  const [showShuttle, setShowShuttle] = useState<boolean>(false)
  const canViewDashboard: boolean =
    user?.role === "ADMIN" || user?.role === "AUDITOR"

  function handleThemeChange(value: string): void {
    setMode(value as ThemeMode)
  }

  return (
    <div className="app-shell">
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
        </nav>
        <div className="app-actions">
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
      <main className="app-main">
        <Outlet />
      </main>
      {showShuttle && <ShuttleDialog onClose={() => setShowShuttle(false)} />}
    </div>
  )
}
