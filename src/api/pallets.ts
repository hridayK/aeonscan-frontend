import { apiFetch } from "./client"
import type { Pallet } from "../types"

export interface LoadPalletPayload {
  pallet_number?: string
  barcode: string
  item_name: string
  quantity: number
  destination_grid_id: string
}

export async function loadPallet(payload: LoadPalletPayload): Promise<Pallet> {
  return apiFetch<Pallet>("/api/pallets/load/", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function unloadPallet(locationGridId: string): Promise<void> {
  await apiFetch<{ detail: string }>("/api/pallets/unload/", {
    method: "POST",
    body: JSON.stringify({ location_grid_id: locationGridId }),
  })
}
