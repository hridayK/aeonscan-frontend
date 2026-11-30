import { apiFetch } from "./client"
import type { Shuttle } from "../types"

export async function getShuttle(): Promise<Shuttle> {
  return apiFetch<Shuttle>("/api/shuttle/")
}
