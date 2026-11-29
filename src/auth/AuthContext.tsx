import { createContext, useContext, useState } from "react"
import type { ReactNode } from "react"

import { login as apiLogin } from "../api/auth"
import type { Role } from "../types"

interface AuthUser {
  userId: number
  role: Role
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

interface JwtPayload {
  role: string
  user_id: number
  exp: number
}

const ACCESS_KEY: string = "aeonscan_access"
const REFRESH_KEY: string = "aeonscan_refresh"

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
    return { userId: payload.user_id, role: payload.role as Role }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }): ReactNode {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(ACCESS_KEY),
  )
  const user: AuthUser | null = token ? decodeToken(token) : null

  async function login(username: string, password: string): Promise<void> {
    const response = await apiLogin(username, password)
    localStorage.setItem(ACCESS_KEY, response.access)
    localStorage.setItem(REFRESH_KEY, response.refresh)
    setToken(response.access)
  }

  function logout(): void {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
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
