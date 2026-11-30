import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent, ReactNode } from "react"

import { getLocations } from "../api/locations"
import { loadPallet } from "../api/pallets"
import { useAuth } from "../auth/AuthContext"
import { Icon } from "../components/Icon"
import { LoadDialog } from "../components/LoadDialog"
import { PalletDetailsDialog } from "../components/PalletDetailsDialog"
import type { Location, Pallet } from "../types"
import "./Map.css"

const COLS: string[] = ["A", "B", "C", "D", "E"]

interface Toast {
  message: string
  undo?: () => void
}

function gridKey(row: number, col: string): string {
  return `${col}${row}`
}

export function WarehouseMap(): ReactNode {
  const { token, user } = useAuth()
  const [locations, setLocations] = useState<Location[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Location | null>(null)
  const [showLoad, setShowLoad] = useState<boolean>(false)
  const [loadDestination, setLoadDestination] = useState<string>("")
  const [refresh, setRefresh] = useState<number>(0)
  const [toast, setToast] = useState<Toast | null>(null)
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const [activeId, setActiveId] = useState<string>("A1")
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const canOperate: boolean =
    user?.role === "ADMIN" || user?.role === "TECHNICIAN"

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Location[] = await getLocations()
        if (!cancelled) {
          setLocations(data)
          setLastSynced(new Date())
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load the map.")
        }
      }
    }

    load()
    const interval: ReturnType<typeof setInterval> = setInterval(load, 30000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [token, refresh])

  const sorted: Location[] = [...locations].sort(
    (a, b) => a.row - b.row || a.col.localeCompare(b.col),
  )

  const rows: { row: number; locations: Location[] }[] = [1, 2, 3, 4, 5].map(
    (r) => ({ row: r, locations: sorted.filter((loc) => loc.row === r) }),
  )

  const byKey: Map<string, Location> = new Map(
    locations.map((loc) => [loc.grid_id, loc]),
  )

  function focusGridCell(id: string): void {
    const cell = document.querySelector<HTMLElement>(`[data-grid-id="${id}"]`)
    cell?.focus()
  }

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
    setActiveId(nextId)
    focusGridCell(nextId)
  }

  function openDetails(loc: Location, cell: HTMLElement): void {
    setActiveId(loc.grid_id)
    returnFocusRef.current = cell
    setSelected(loc)
  }

  function openLoad(loc: Location, cell: HTMLElement): void {
    setActiveId(loc.grid_id)
    returnFocusRef.current = cell
    setLoadDestination(loc.grid_id)
    setShowLoad(true)
  }

  function restoreFocus(): void {
    returnFocusRef.current?.focus()
  }

  async function handleUndo(pallet: Pallet, gridId: string): Promise<void> {
    setToast(null)
    try {
      await loadPallet({
        pallet_number: pallet.pallet_number,
        barcode: pallet.barcode,
        item_name: pallet.item_name,
        quantity: pallet.quantity,
        destination_grid_id: gridId,
      })
      setRefresh((n) => n + 1)
      setToast({ message: `Pallet ${pallet.pallet_number} restored.` })
    } catch {
      setToast({ message: "Could not restore the pallet." })
    }
  }

  return (
    <div className="map-page">
      <h1>Warehouse Map</h1>

      {toast !== null && (
        <p className="toast" role="status">
          <span>{toast.message}</span>
          {toast.undo !== undefined && (
            <button type="button" className="toast-undo" onClick={toast.undo}>
              <Icon name="undo" size={14} />
              Undo
            </button>
          )}
          <button
            type="button"
            className="toast-dismiss"
            aria-label="Dismiss"
            title="Dismiss"
            onClick={() => setToast(null)}
          >
            <Icon name="close" size={14} />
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

      <p className="live-status">
        <span
          className={`live-dot${error !== null ? " offline" : ""}`}
          aria-hidden="true"
        />
        {error !== null
          ? "Offline — retrying every 30 seconds"
          : lastSynced === null
            ? "Connecting to warehouse…"
            : `Live · updated ${lastSynced.toLocaleTimeString()}`}
      </p>

      {error !== null && (
        <div className="map-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setRefresh((n) => n + 1)}>
            <Icon name="refresh" size={15} />
            Retry now
          </button>
        </div>
      )}

      {canOperate && (
        <p className="map-hint">Click a free location to load a pallet.</p>
      )}

      {!canOperate && (
        <p className="read-only-badge">
          Read-only view — your role can inspect pallets but cannot load or
          unload.
        </p>
      )}

      <div
        role="grid"
        aria-label="Warehouse floor"
        className="grid"
        onKeyDown={handleKeyDown}
      >
        {rows.map(({ row, locations: rowLocations }) => (
          <div key={row} role="row" className="grid-row">
            {rowLocations.map((loc) => {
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
              const isReadOnly: boolean =
                !canOperate && !isTransfer && !isOccupied
              return (
                <button
                  key={loc.grid_id}
                  type="button"
                  role="gridcell"
                  data-grid-id={loc.grid_id}
                  tabIndex={loc.grid_id === activeId ? 0 : -1}
                  className={`cell ${stateClass}${isReadOnly ? " readonly" : ""}`}
                  aria-label={label}
                  aria-disabled={isReadOnly || undefined}
                  title={
                    isOccupied && loc.pallet !== null
                      ? loc.pallet.pallet_number
                      : undefined
                  }
                  onClick={(event) => {
                    if (loc.is_occupied) {
                      openDetails(loc, event.currentTarget)
                    } else if (canOperate && !loc.is_transfer_point) {
                      openLoad(loc, event.currentTarget)
                    } else {
                      setActiveId(loc.grid_id)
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
        ))}
      </div>

      {selected !== null && selected.pallet !== null && (
        <PalletDetailsDialog
          pallet={selected.pallet}
          locationGridId={selected.grid_id}
          canOperate={canOperate}
          onClose={() => {
            setSelected(null)
            restoreFocus()
          }}
          onUnloaded={(pallet, gridId) => {
            setSelected(null)
            restoreFocus()
            setRefresh((n) => n + 1)
            setToast({
              message: `Pallet ${pallet.pallet_number} unloaded.`,
              undo: () => handleUndo(pallet, gridId),
            })
          }}
        />
      )}

      {showLoad && (
        <LoadDialog
          locations={locations}
          initialDestination={loadDestination}
          onClose={() => {
            setShowLoad(false)
            restoreFocus()
          }}
          onLoaded={(palletNumber) => {
            setShowLoad(false)
            restoreFocus()
            setRefresh((n) => n + 1)
            setToast({ message: `Pallet ${palletNumber} loaded.` })
          }}
        />
      )}
    </div>
  )
}
