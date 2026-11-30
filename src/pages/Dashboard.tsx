import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import { getStats } from "../api/stats"
import { useAuth } from "../auth/AuthContext"
import type { Stats } from "../types"
import "./Dashboard.css"

export function DashboardPage(): ReactNode {
  const { token } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Stats = await getStats(token)
        if (!cancelled) {
          setStats(data)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load the dashboard.")
        }
      }
    }

    load()
    const interval: ReturnType<typeof setInterval> = setInterval(load, 30000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [token])

  if (stats === null) {
    return (
      <div className="dashboard-page">
        <h1>Dashboard</h1>
        {error !== null && <p role="alert">{error}</p>}
        <p>Loading…</p>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <h1>Dashboard</h1>

      {error !== null && <p role="alert">{error}</p>}

      <section className="stat-cards" aria-label="Current occupancy">
        <div className="stat-card">
          <span className="stat-value">{stats.current_occupied}</span>
          <span className="stat-label">Occupied</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.current_free}</span>
          <span className="stat-label">Free</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.capacity}</span>
          <span className="stat-label">Capacity</span>
        </div>
      </section>

      <section aria-label="Occupancy over the past seven days">
        <h2>Past seven days</h2>

        <ul className="chart-legend" aria-label="Chart legend">
          <li>
            <span className="swatch occupied" aria-hidden="true" />
            Occupied
          </li>
          <li>
            <span className="swatch free" aria-hidden="true" />
            Free
          </li>
        </ul>

        <div
          className="chart"
          role="img"
          aria-label="Occupied and free storage over the past seven days"
        >
          {stats.history.map((point) => (
            <div className="chart-column" key={point.date}>
              <span className="chart-count">{point.occupied_count}</span>
              <div className="chart-bar">
                <div
                  className="bar-segment free"
                  style={{ height: `${(point.free_count / stats.capacity) * 100}%` }}
                />
                <div
                  className="bar-segment occupied"
                  style={{
                    height: `${(point.occupied_count / stats.capacity) * 100}%`,
                  }}
                />
              </div>
              <span className="chart-label">{point.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </section>

      <table className="visually-hidden">
        <caption>Occupancy over the past seven days</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Occupied</th>
            <th scope="col">Free</th>
          </tr>
        </thead>
        <tbody>
          {stats.history.map((point) => (
            <tr key={point.date}>
              <td>{point.date}</td>
              <td>{point.occupied_count}</td>
              <td>{point.free_count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
