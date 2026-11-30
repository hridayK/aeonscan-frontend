import { useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { useNavigate } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import "./Login.css"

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
    <form className="login-page" onSubmit={handleSubmit}>
      <h1>Log in</h1>
      <label>
        <span>Username</span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          required
        />
      </label>
      <label>
        <span>Password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error !== null && <p role="alert">{error}</p>}
      <button type="submit" className="primary">
        Log in
      </button>
    </form>
  )
}
