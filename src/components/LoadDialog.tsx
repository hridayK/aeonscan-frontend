import { useEffect, useRef, useState } from "react"
import type { FormEvent, KeyboardEvent, ReactNode } from "react"

import { ApiError } from "../api/client"
import { loadPallet } from "../api/pallets"
import type { LoadPalletPayload } from "../api/pallets"
import { useAuth } from "../auth/AuthContext"
import type { Location } from "../types"
import "./Dialog.css"
import "./LoadDialog.css"

interface LoadDialogProps {
  locations: Location[]
  initialDestination?: string
  onClose: () => void
  onLoaded: (palletNumber: string) => void
}

function BarcodeIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <rect x="2" y="4" width="2" height="16" />
      <rect x="6" y="4" width="1" height="16" />
      <rect x="9" y="4" width="3" height="16" />
      <rect x="14" y="4" width="1" height="16" />
      <rect x="17" y="4" width="2" height="16" />
      <rect x="21" y="4" width="1" height="16" />
    </svg>
  )
}

function InfoIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="12" y1="11" x2="12" y2="17" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="7.5" r="1.3" fill="currentColor" />
    </svg>
  )
}

export function LoadDialog({
  locations,
  initialDestination,
  onClose,
  onLoaded,
}: LoadDialogProps): ReactNode {
  const { token } = useAuth()
  const dialogRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [barcode, setBarcode] = useState<string>("")
  const [itemName, setItemName] = useState<string>("")
  const [quantity, setQuantity] = useState<string>("")
  const [destination, setDestination] = useState<string>(initialDestination ?? "")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [showInfo, setShowInfo] = useState<boolean>(false)
  const [palletNumber, setPalletNumber] = useState<string>("")

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  const freeLocations: Location[] = locations.filter(
    (loc) => !loc.is_transfer_point && !loc.is_occupied,
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (token === null) return
    setError(null)
    setSubmitting(true)
    try {
      const payload: LoadPalletPayload = {
        barcode,
        item_name: itemName,
        quantity: Number(quantity),
        destination_grid_id: destination,
      }
      if (palletNumber.trim() !== "") {
        payload.pallet_number = palletNumber.trim()
      }
      const pallet = await loadPallet(payload)
      onLoaded(pallet.pallet_number)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("That location was taken by another user. Try again.")
      } else {
        setError("Failed to load the pallet.")
      }
      setSubmitting(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      if (!submitting) onClose()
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

  function handleBackdropClose(): void {
    if (!submitting) onClose()
  }

  return (
    <div className="dialog-backdrop" onMouseDown={handleBackdropClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="load-title"
        tabIndex={-1}
        className="dialog"
        onKeyDown={handleKeyDown}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="load-title">Load Pallet</h2>
        <form ref={formRef} onSubmit={handleSubmit}>
          <label>
            <span className="label-row">
              Pallet number
              <button
                type="button"
                className="info-button"
                aria-label="About pallet number format"
                aria-expanded={showInfo}
                onClick={() => setShowInfo((v) => !v)}
              >
                <InfoIcon />
              </button>
            </span>
            <input
              value={palletNumber}
              onChange={(event) => setPalletNumber(event.target.value)}
              placeholder="Auto-generated if left blank"
            />
            {showInfo && (
              <span className="info-text">
                Leave blank to auto-generate a number. Format: A-0001-2026-11-30.
                The prefix runs from A to Z, then AA, AB, and so on. The
                four-digit number resets each day.
              </span>
            )}
          </label>
          <label>
            <span className="label-row">
              Barcode <span className="required">(required)</span>
            </span>
            <span className="barcode-field">
              <BarcodeIcon />
              <input
                value={barcode}
                onChange={(event) => setBarcode(event.target.value)}
                aria-describedby={`barcode-hint${error !== null ? " load-error" : ""}`}
                required
              />
            </span>
            <span className="hint" id="barcode-hint">
              Barcode scanning is not available yet. Enter the code manually.
            </span>
          </label>
          <label>
            <span className="label-row">
              Item name <span className="required">(required)</span>
            </span>
            <input
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
              aria-describedby={error !== null ? "load-error" : undefined}
              required
            />
          </label>
          <label>
            <span className="label-row">
              Quantity <span className="required">(required)</span>
            </span>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              aria-describedby={error !== null ? "load-error" : undefined}
              required
            />
          </label>
          <label>
            <span className="label-row">
              Destination <span className="required">(required)</span>
            </span>
            <select
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              aria-describedby={error !== null ? "load-error" : undefined}
              required
            >
              <option value="">Select a free location</option>
              {freeLocations.map((loc) => (
                <option key={loc.grid_id} value={loc.grid_id}>
                  {loc.grid_id}
                </option>
              ))}
            </select>
          </label>
          {error !== null && (
            <div id="load-error" className="dialog-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  formRef.current?.requestSubmit()
                }}
              >
                Retry
              </button>
            </div>
          )}
          <div className="dialog-actions">
            <button type="submit" className="primary" disabled={submitting}>
              Load
            </button>
            <button type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
