import type { ReactNode } from "react"
import { NavLink, Outlet } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import "./AppShell.css"

export function AppShell(): ReactNode {
  const { user, logout } = useAuth()
  const canViewDashboard: boolean =
    user?.role === "ADMIN" || user?.role === "AUDITOR"

  return (
    <div className="app-shell">
      <header className="app-header">
        <nav aria-label="Primary">
          <NavLink to="/" end>
            Map
          </NavLink>
          <NavLink to="/shuttle">Shuttle</NavLink>
          {canViewDashboard && <NavLink to="/dashboard">Dashboard</NavLink>}
        </nav>
        <button type="button" className="logout-button" onClick={logout}>
          Log out
        </button>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
