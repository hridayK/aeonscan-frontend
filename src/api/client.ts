import { API_BASE_URL } from "../config"

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface ApiFetchOptions {
  retryOn401?: boolean
}

// The access token lives in memory only (never localStorage).
let accessToken: string | null = null
let refreshHandler: (() => Promise<boolean>) | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function setRefreshHandler(handler: (() => Promise<boolean>) | null): void {
  refreshHandler = handler
}

async function rawFetch<T>(
  path: string,
  options: RequestInit,
  token: string | null,
): Promise<T> {
  const headers: Headers = new Headers(options.headers)
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  const response: Response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  })
  if (!response.ok) {
    throw new ApiError(`Request failed with status ${response.status}`, response.status)
  }
  return (await response.json()) as T
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  opts: ApiFetchOptions = {},
): Promise<T> {
  const retryOn401: boolean = opts.retryOn401 ?? true
  try {
    return await rawFetch<T>(path, options, accessToken)
  } catch (err) {
    if (
      retryOn401 &&
      err instanceof ApiError &&
      err.status === 401 &&
      refreshHandler !== null
    ) {
      const refreshed: boolean = await refreshHandler()
      if (refreshed) {
        return rawFetch<T>(path, options, accessToken)
      }
    }
    throw err
  }
}
