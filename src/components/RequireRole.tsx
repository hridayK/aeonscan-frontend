import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import type { Role } from "../types"

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[]
  children: ReactNode
}): ReactNode {
  const { user } = useAuth()
  if (user === null || !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
