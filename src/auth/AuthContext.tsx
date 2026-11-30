import { createContext, useCallback, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"

import {
  getUserAccess,
  login as apiLogin,
  logout as apiLogout,
  refresh as apiRefresh,
} from "../api/auth"
import { setAccessToken, setRefreshHandler } from "../api/client"
import type { Role } from "../types"

interface AuthUser {
  userId: number
  role: Role
  username: string
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  ready: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

interface JwtPayload {
  role: string
  user_id: number
  username: string
  exp: number
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function base64UrlDecode(input: string): string {
  const base64: string = input.replace(/-/g, "+").replace(/_/g, "/")
  const padded: string = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
  return atob(padded)
}

function decodeToken(token: string): AuthUser | null {
  try {
    const payload: JwtPayload = JSON.parse(
      base64UrlDecode(token.split(".")[1]),
    ) as JwtPayload
    // Verify expiry: a token that has passed its "exp" is treated as absent.
    if (payload.exp === undefined || payload.exp * 1000 <= Date.now()) {
      return null
    }
    return {
      userId: payload.user_id,
      role: payload.role as Role,
      username: payload.username ?? "",
    }
  } catch {
    return null
  }
}

function getExpiryMs(token: string): number | null {
  try {
    const payload: { exp?: number } = JSON.parse(
      base64UrlDecode(token.split(".")[1]),
    ) as { exp?: number }
    return payload.exp !== undefined ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }): ReactNode {
  const [token, setToken] = useState<string | null>(null)
  const [ready, setReady] = useState<boolean>(false)
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null)

  const tokenUser: AuthUser | null = token !== null ? decodeToken(token) : null
  // The live user from the server wins over the role baked into the JWT.
  const user: AuthUser | null = sessionUser ?? tokenUser

  const applyToken = useCallback((next: string | null): void => {
    setAccessToken(next)
    setToken(next)
  }, [])

  const syncUser = useCallback(async (): Promise<boolean> => {
    try {
      const access = await getUserAccess()
      if (!access.is_active) {
        setSessionUser(null)
        applyToken(null)
        return false
      }
      setSessionUser({
        userId: access.user_id,
        username: access.username,
        role: access.role as Role,
      })
      return true
    } catch {
      return false
    }
  }, [applyToken])

  const doRefresh = useCallback(async (): Promise<boolean> => {
    try {
      const access: string = await apiRefresh()
      applyToken(access)
      return true
    } catch {
      applyToken(null)
      return false
    }
  }, [applyToken])

  // Register the silent-refresh handler used by the API client on a 401.
  useEffect(() => {
    setRefreshHandler(doRefresh)
    return () => setRefreshHandler(null)
  }, [doRefresh])

  // Silent refresh on load: restore the session from the HttpOnly cookie.
  useEffect(() => {
    let cancelled: boolean = false
    async function bootstrap(): Promise<void> {
      try {
        const access: string = await apiRefresh()
        if (!cancelled) {
          applyToken(access)
          await syncUser()
        }
      } catch {
        if (!cancelled) applyToken(null)
      } finally {
        if (!cancelled) setReady(true)
      }
    }
    bootstrap()
    return () => {
      cancelled = true
    }
  }, [applyToken, syncUser])

  // Proactively refresh shortly before the access token expires.
  useEffect(() => {
    if (token === null) return
    const expiry: number | null = getExpiryMs(token)
    if (expiry === null) return
    const delay: number = expiry - Date.now() - 30_000
    if (delay <= 0) {
      void doRefresh()
      return
    }
    const id: ReturnType<typeof setTimeout> = setTimeout(() => {
      void doRefresh()
    }, delay)
    return () => clearTimeout(id)
  }, [token, doRefresh])

  // Keep the visible role and active state in sync with the server.
  useEffect(() => {
    if (!ready || token === null) return
    const check = (): void => {
      void syncUser()
    }
    const interval: ReturnType<typeof setInterval> = setInterval(check, 30000)
    const onVisible = (): void => {
      if (document.visibilityState === "visible") check()
    }
    window.addEventListener("focus", check)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", check)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [ready, token, syncUser])

  async function login(username: string, password: string): Promise<void> {
    const response = await apiLogin(username, password)
    applyToken(response.access)
    await syncUser()
  }

  async function logout(): Promise<void> {
    applyToken(null)
    setSessionUser(null)
    try {
      await apiLogout()
    } catch {
      // Ignore: the session is already cleared locally.
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, ready, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context: AuthContextValue | undefined = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
