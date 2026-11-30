import { apiFetch } from "./client"
import type { Shuttle } from "../types"

export async function getShuttle(token: string): Promise<Shuttle> {
  return apiFetch<Shuttle>("/api/shuttle/", {}, token)
}
