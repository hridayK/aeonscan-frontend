export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN"

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  item_name: string
  quantity: number
}

export interface Location {
  grid_id: string
  row: number
  col: string
  is_transfer_point: boolean
  is_occupied: boolean
  pallet: Pallet | null
}
