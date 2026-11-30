import { apiFetch } from "./client"
import type { Stats } from "../types"

export async function getStats(token: string): Promise<Stats> {
  return apiFetch<Stats>("/api/stats/", {}, token)
}
