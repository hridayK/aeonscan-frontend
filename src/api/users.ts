import { apiFetch } from "./client"
import type { Role, User } from "../types"

export interface CreateUserPayload {
  username: string
  password: string
  role: Role
}

export interface UpdateUserPayload {
  role?: string
  password?: string
}

export async function getUsers(): Promise<User[]> {
  return apiFetch<User[]>("/api/users/")
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  return apiFetch<User>("/api/users/", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateUser(
  id: number,
  payload: UpdateUserPayload,
): Promise<User> {
  return apiFetch<User>(`/api/users/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function toggleUserActive(id: number): Promise<User> {
  return apiFetch<User>(`/api/users/${id}/deactivate/`, { method: "POST" })
}
