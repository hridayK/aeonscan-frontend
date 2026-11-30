import { useEffect, useState } from "react"
import type { KeyboardEvent, ReactNode } from "react"

import { getLocations } from "../api/locations"
import { unloadPallet } from "../api/pallets"
import { useAuth } from "../auth/AuthContext"
import { LoadDialog } from "../components/LoadDialog"
import type { Location } from "../types"
import "./Map.css"

const COLS: string[] = ["A", "B", "C", "D", "E"]

function gridKey(row: number, col: string): string {
  return `${col}${row}`
}

export function WarehouseMap(): ReactNode {
  const { token, user, logout } = useAuth()
  const [locations, setLocations] = useState<Location[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Location | null>(null)
  const [showLoad, setShowLoad] = useState<boolean>(false)
  const [loadDestination, setLoadDestination] = useState<string>("")
  const [refresh, setRefresh] = useState<number>(0)
  const [toast, setToast] = useState<string | null>(null)
  const canOperate: boolean =
    user?.role === "ADMIN" || user?.role === "TECHNICIAN"

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Location[] = await getLocations(token)
        if (!cancelled) {
          setLocations(data)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load the map.")
        }
      }
    }

    load()
    const interval: ReturnType<typeof setInterval> = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [token, refresh])

  const byKey: Map<string, Location> = new Map(
    locations.map((loc) => [loc.grid_id, loc]),
  )

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const key: string = event.key
    if (
      key !== "ArrowUp" &&
      key !== "ArrowDown" &&
      key !== "ArrowLeft" &&
      key !== "ArrowRight"
    ) {
      return
    }
    event.preventDefault()
    const cell = event.target as HTMLElement
    const gridId: string | undefined = cell.dataset.gridId
    if (gridId === undefined) return
    const loc: Location | undefined = byKey.get(gridId)
    if (loc === undefined) return

    const colIndex: number = COLS.indexOf(loc.col)
    let nextRow: number = loc.row
    let nextColIndex: number = colIndex
    if (key === "ArrowUp") nextRow -= 1
    if (key === "ArrowDown") nextRow += 1
    if (key === "ArrowLeft") nextColIndex -= 1
    if (key === "ArrowRight") nextColIndex += 1
    if (nextRow < 1 || nextRow > 5 || nextColIndex < 0 || nextColIndex > 4) {
      return
    }
    const nextId: string = gridKey(nextRow, COLS[nextColIndex])
    const nextCell: HTMLElement | null = event.currentTarget.querySelector(
      `[data-grid-id="${nextId}"]`,
    )
    nextCell?.focus()
  }

  const sorted: Location[] = [...locations].sort(
    (a, b) => a.row - b.row || a.col.localeCompare(b.col),
  )

  async function handleUnload(): Promise<void> {
    if (token === null || selected === null || selected.pallet === null) return
    const palletNumber: string = selected.pallet.pallet_number
    const gridId: string = selected.grid_id
    try {
      await unloadPallet(gridId, token)
      setSelected(null)
      setRefresh((n) => n + 1)
      setToast(`Pallet ${palletNumber} unloaded.`)
    } catch {
      setToast("Failed to unload the pallet.")
    }
  }

  return (
    <div className="map-page">
      <header className="map-header">
        <h1>Warehouse Map</h1>
        <button type="button" onClick={logout}>
          Log out
        </button>
      </header>

      {toast !== null && (
        <p className="toast" role="status">
          {toast}
          <button
            type="button"
            className="toast-dismiss"
            aria-label="Dismiss"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </p>
      )}

      <ul className="legend" aria-label="Map legend">
        <li className="legend-item">
          <span className="swatch transfer" aria-hidden="true" />
          Transfer point (A1)
        </li>
        <li className="legend-item">
          <span className="swatch free" aria-hidden="true" />
          Free
        </li>
        <li className="legend-item">
          <span className="swatch occupied" aria-hidden="true" />
          Occupied
        </li>
      </ul>

      {error !== null && <p role="alert">{error}</p>}

      {canOperate && (
        <p className="map-hint">Click a free location to load a pallet.</p>
      )}

      <div
        role="grid"
        aria-label="Warehouse floor"
        className="grid"
        onKeyDown={handleKeyDown}
      >
        {sorted.map((loc) => {
          const isTransfer: boolean = loc.is_transfer_point
          const isOccupied: boolean = loc.is_occupied
          const stateClass: string = isTransfer
            ? "transfer"
            : isOccupied
              ? "occupied"
              : "free"
          const label: string = isTransfer
            ? `Location ${loc.grid_id}, transfer point`
            : isOccupied
              ? `Location ${loc.grid_id}, occupied by pallet ${loc.pallet?.pallet_number ?? "unknown"}`
              : `Location ${loc.grid_id}, empty`
          return (
            <button
              key={loc.grid_id}
              type="button"
              role="gridcell"
              data-grid-id={loc.grid_id}
              className={`cell ${stateClass}`}
              aria-label={label}
              onClick={() => {
                if (loc.is_occupied) {
                  setSelected(loc)
                } else if (canOperate && !loc.is_transfer_point) {
                  setLoadDestination(loc.grid_id)
                  setShowLoad(true)
                }
              }}
            >
              <span className="cell-id">{loc.grid_id}</span>
              <span className="cell-state">
                {isTransfer
                  ? "Transfer"
                  : isOccupied
                    ? loc.pallet?.pallet_number
                    : "Empty"}
              </span>
            </button>
          )
        })}
      </div>

      {selected !== null && selected.pallet !== null && (
        <section className="inspector" aria-label="Pallet details">
          <h2>Pallet {selected.pallet.pallet_number}</h2>
          <dl>
            <dt>Barcode</dt>
            <dd>{selected.pallet.barcode}</dd>
            <dt>Item</dt>
            <dd>{selected.pallet.item_name}</dd>
            <dt>Quantity</dt>
            <dd>{selected.pallet.quantity}</dd>
          </dl>
          <div className="inspector-actions">
            {canOperate && (
              <button type="button" onClick={handleUnload}>
                Unload
              </button>
            )}
            <button type="button" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </section>
      )}

      {showLoad && (
        <LoadDialog
          locations={locations}
          initialDestination={loadDestination}
          onClose={() => setShowLoad(false)}
          onLoaded={(palletNumber) => {
            setShowLoad(false)
            setRefresh((n) => n + 1)
            setToast(`Pallet ${palletNumber} loaded.`)
          }}
        />
      )}
    </div>
  )
}
