import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent, ReactNode } from "react"

import { getShuttle } from "../api/shuttle"
import { useAuth } from "../auth/AuthContext"
import { Icon } from "./Icon"
import type { Shuttle, ShuttleStatus } from "../types"
import "./Dialog.css"
import "./ShuttleDialog.css"

const STATUS_LABELS: Record<ShuttleStatus, string> = {
  IDLE: "Idle",
  MOVING_TO_STORAGE: "Moving to storage",
  MOVING_TO_A1: "Moving to A1",
}

interface ShuttleDialogProps {
  onClose: () => void
}

export function ShuttleDialog({ onClose }: ShuttleDialogProps): ReactNode {
  const { token } = useAuth()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [shuttle, setShuttle] = useState<Shuttle | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Shuttle = await getShuttle()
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

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      onClose()
      return
    }
    if (event.key !== "Tab") return
    const dialog = dialogRef.current
    if (dialog === null) return
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hasAttribute("disabled"))
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shuttle-title"
        tabIndex={-1}
        className="dialog"
        onKeyDown={handleKeyDown}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="dialog-close"
          aria-label="Close dialog"
          title="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </button>
        <h2 id="shuttle-title">Shuttle status</h2>

        {error !== null && <p role="alert">{error}</p>}

        {shuttle !== null && (
          <dl className="shuttle-list">
            <div className="shuttle-row">
              <dt>
                <Icon name="shuttle" size={15} />
                Identifier
              </dt>
              <dd>{shuttle.id}</dd>
            </div>
            <div className="shuttle-row">
              <dt>
                <Icon name="activity" size={15} />
                Status
              </dt>
              <dd>
                <span
                  className={`status-badge ${shuttle.status.toLowerCase()}`}
                >
                  {STATUS_LABELS[shuttle.status]}
                </span>
              </dd>
            </div>
            <div className="shuttle-row">
              <dt>
                <Icon name="battery" size={15} />
                Battery
              </dt>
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
    </div>
  )
}
