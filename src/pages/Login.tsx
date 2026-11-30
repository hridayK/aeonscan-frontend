import { useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { useNavigate } from "react-router-dom"

import { useAuth } from "../auth/AuthContext"
import { Icon } from "../components/Icon"
import "./Login.css"

export function Login(): ReactNode {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const errorRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (error !== null) {
      errorRef.current?.focus()
    }
  }, [error])

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(username, password)
      navigate("/")
    } catch {
      setError("Login failed. Check your username and password.")
      setSubmitting(false)
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <main className="login-main" id="main-content">
        <form className="login-page" onSubmit={handleSubmit}>
          <h1>Log in</h1>
          <label>
            <span>Username (required)</span>
            <span className="field-with-icon">
              <Icon name="user" size={17} />
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                aria-describedby={error !== null ? "login-error" : undefined}
                required
              />
            </span>
          </label>
          <label>
            <span>Password (required)</span>
            <span className="field-with-icon">
              <Icon name="lock" size={17} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                aria-describedby={error !== null ? "login-error" : undefined}
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
              </button>
            </span>
          </label>
          {error !== null && (
            <p id="login-error" role="alert" tabIndex={-1} ref={errorRef}>
              {error}
            </p>
          )}
          <button type="submit" className="primary" disabled={submitting}>
            {submitting ? "Logging in…" : "Log in"}
          </button>
        </form>
      </main>
    </>
  )
}
