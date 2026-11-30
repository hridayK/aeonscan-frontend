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

export type ShuttleStatus = "IDLE" | "MOVING_TO_STORAGE" | "MOVING_TO_A1"

export interface Shuttle {
  id: number
  status: ShuttleStatus
  battery_percentage: number
}

export interface HistoryPoint {
  date: string
  occupied_count: number
  free_count: number
}

export interface Stats {
  current_occupied: number
  current_free: number
  capacity: number
  history: HistoryPoint[]
}

export type PalletEventAction = "LOADED" | "UNLOADED"

export interface PalletEvent {
  id: number
  action: PalletEventAction
  pallet_number: string
  location_grid_id: string
  performed_by: string | null
  timestamp: string
}

export interface User {
  id: number
  username: string
  role: Role
  is_active: boolean
}
