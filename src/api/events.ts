import { apiFetch } from "./client"
import type { PalletEvent } from "../types"

export interface EventFilters {
  action?: string
  locations?: string[]
  search?: string
  user?: string
  date_from?: string
  date_to?: string
}

export async function getEvents(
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
  if (filters.user) params.set("user", filters.user)
  if (filters.date_from) params.set("date_from", filters.date_from)
  if (filters.date_to) params.set("date_to", filters.date_to)
  const qs: string = params.toString()
  return apiFetch<PalletEvent[]>(
    qs === "" ? "/api/events/" : `/api/events/?${qs}`,
  )
}
