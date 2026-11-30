import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent, ReactNode } from "react"

import { unloadPallet } from "../api/pallets"
import { useAuth } from "../auth/AuthContext"
import type { Pallet } from "../types"
import "./Dialog.css"
import "./PalletDetailsDialog.css"

interface PalletDetailsDialogProps {
  pallet: Pallet
  locationGridId: string
  canOperate: boolean
  onClose: () => void
  onUnloaded: (palletNumber: string) => void
}

export function PalletDetailsDialog({
  pallet,
  locationGridId,
  canOperate,
  onClose,
  onUnloaded,
}: PalletDetailsDialogProps): ReactNode {
  const { token } = useAuth()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  async function handleUnload(): Promise<void> {
    if (token === null) return
    setError(null)
    setSubmitting(true)
    try {
      await unloadPallet(locationGridId, token)
      onUnloaded(pallet.pallet_number)
    } catch {
      setError("Failed to unload the pallet.")
      setSubmitting(false)
    }
  }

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
        aria-labelledby="details-title"
        tabIndex={-1}
        className="dialog"
        onKeyDown={handleKeyDown}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="details-title">Pallet {pallet.pallet_number}</h2>
        <dl className="details-list">
          <div>
            <dt>Location</dt>
            <dd>{locationGridId}</dd>
          </div>
          <div>
            <dt>Pallet number</dt>
            <dd>{pallet.pallet_number}</dd>
          </div>
          <div>
            <dt>Barcode</dt>
            <dd>{pallet.barcode}</dd>
          </div>
          <div>
            <dt>Item</dt>
            <dd>{pallet.item_name}</dd>
          </div>
          <div>
            <dt>Quantity</dt>
            <dd>{pallet.quantity}</dd>
          </div>
        </dl>
        {error !== null && <p role="alert">{error}</p>}
        <div className="dialog-actions">
          {canOperate && (
            <button
              type="button"
              className="danger"
              onClick={handleUnload}
              disabled={submitting}
            >
              Unload
            </button>
          )}
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
