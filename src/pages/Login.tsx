import { useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { useNavigate } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"

export function Login(): ReactNode {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError(null)
    try {
      await login(username, password)
      navigate("/")
    } catch {
      setError("Login failed. Check your username and password.")
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1>Log in</h1>
      <label>
        Username
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error !== null && <p role="alert">{error}</p>}
      <button type="submit">Log in</button>
    </form>
  )
}
