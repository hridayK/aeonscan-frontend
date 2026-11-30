import { apiFetch } from "./client"
import type { Location } from "../types"

export async function getLocations(): Promise<Location[]> {
  return apiFetch<Location[]>("/api/locations/")
}
