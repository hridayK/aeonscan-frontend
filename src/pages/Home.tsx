import type { ReactNode } from "react"

import { useAuth } from "../auth/AuthContext"

export function Home(): ReactNode {
  const { user, logout } = useAuth()
  return (
    <div>
      <p>
        Logged in as {user?.role ?? "unknown"} (user id {user?.userId ?? "?"})
      </p>
      <button type="button" onClick={logout}>
        Log out
      </button>
    </div>
  )
}
