import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import { getShuttle } from "../api/shuttle"
import { useAuth } from "../auth/AuthContext"
import type { Shuttle, ShuttleStatus } from "../types"
import "./Shuttle.css"

const STATUS_LABELS: Record<ShuttleStatus, string> = {
  IDLE: "Idle",
  MOVING_TO_STORAGE: "Moving to storage",
  MOVING_TO_A1: "Moving to A1",
}

export function ShuttlePage(): ReactNode {
  const { token } = useAuth()
  const [shuttle, setShuttle] = useState<Shuttle | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Shuttle = await getShuttle(token)
        if (!cancelled) {
          setShuttle(data)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load shuttle status.")
        }
      }
    }

    load()
    const interval: ReturnType<typeof setInterval> = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [token])

  return (
    <div className="shuttle-page">
      <h1>Shuttle status</h1>

      {error !== null && <p role="alert">{error}</p>}

      {shuttle !== null && (
        <dl className="shuttle-card">
          <div className="shuttle-row">
            <dt>Identifier</dt>
            <dd>{shuttle.id}</dd>
          </div>
          <div className="shuttle-row">
            <dt>Status</dt>
            <dd>
              <span className={`status-badge ${shuttle.status.toLowerCase()}`}>
                {STATUS_LABELS[shuttle.status]}
              </span>
            </dd>
          </div>
          <div className="shuttle-row">
            <dt>Battery</dt>
            <dd className="battery">
              <meter
                min={0}
                max={100}
                value={shuttle.battery_percentage}
                low={20}
                optimum={80}
              >
                {shuttle.battery_percentage}%
              </meter>
              <span>{shuttle.battery_percentage}%</span>
            </dd>
          </div>
        </dl>
      )}
    </div>
  )
}
