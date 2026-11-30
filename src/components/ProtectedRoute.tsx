import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"

export function ProtectedRoute({ children }: { children: ReactNode }): ReactNode {
  const { user, ready } = useAuth()
  if (!ready) return null
  if (user === null) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
