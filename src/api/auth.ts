import { apiFetch } from "./client"

export interface LoginResponse {
  access: string
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>(
    "/api/auth/login/",
    { method: "POST", body: JSON.stringify({ username, password }) },
    { retryOn401: false },
  )
}

export async function refresh(): Promise<string> {
  const data = await apiFetch<{ access: string }>(
    "/api/auth/refresh/",
    { method: "POST" },
    { retryOn401: false },
  )
  return data.access
}

export async function logout(): Promise<void> {
  await apiFetch("/api/auth/logout/", { method: "POST" }, { retryOn401: false })
}
