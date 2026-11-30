import { apiFetch } from "./client"
import type { PalletEvent } from "../types"

export interface EventFilters {
  action?: string
  locations?: string[]
  search?: string
}

export async function getEvents(
  token: string,
  filters: EventFilters = {},
): Promise<PalletEvent[]> {
  const params: URLSearchParams = new URLSearchParams()
  if (filters.action) params.set("action", filters.action)
  if (filters.locations) {
    for (const location of filters.locations) {
      params.append("location", location)
    }
  }
  if (filters.search) params.set("search", filters.search)
  const qs: string = params.toString()
  return apiFetch<PalletEvent[]>(
    qs === "" ? "/api/events/" : `/api/events/?${qs}`,
    {},
    token,
  )
}
