import { useEffect, useState } from "react"
import type { FormEvent, ReactNode } from "react"

import { createUser, getUsers, toggleUserActive, updateUser } from "../api/users"
import type { CreateUserPayload } from "../api/users"
import { useAuth } from "../auth/AuthContext"
import { Icon } from "../components/Icon"
import type { Role, User } from "../types"
import "./Users.css"

const ROLES: Role[] = ["ADMIN", "AUDITOR", "TECHNICIAN"]

function roleLabel(role: Role): string {
  return role.charAt(0) + role.slice(1).toLowerCase()
}

export function UsersPage(): ReactNode {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [username, setUsername] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [role, setRole] = useState<Role>("TECHNICIAN")
  const [creating, setCreating] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function load(): Promise<void> {
    try {
      const data: User[] = await getUsers()
      setUsers(data)
      setError(null)
    } catch {
      setError("Failed to load users.")
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFormError(null)
    setCreating(true)
    try {
      const payload: CreateUserPayload = {
        username: username.trim(),
        password,
        role,
      }
      const created: User = await createUser(payload)
      setUsers((prev) =>
        [...prev, created].sort((a, b) => a.username.localeCompare(b.username)),
      )
      setUsername("")
      setPassword("")
      setRole("TECHNICIAN")
    } catch {
      setFormError("Could not create the user. The username may already exist.")
    } finally {
      setCreating(false)
    }
  }

  async function handleRoleChange(id: number, next: Role): Promise<void> {
    try {
      const updated: User = await updateUser(id, { role: next })
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)))
    } catch {
      setError("Could not update the user.")
    }
  }

  async function handleToggleActive(id: number): Promise<void> {
    try {
      const updated: User = await toggleUserActive(id)
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)))
    } catch {
      setError("Could not update the user.")
    }
  }

  return (
    <div className="users-page">
      <h1>Users</h1>

      {error !== null && <p role="alert">{error}</p>}

      <section className="create-user" aria-label="Create user">
        <h2>Create user</h2>
        <form className="create-user-form" onSubmit={handleCreate}>
          <label>
            <span>Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
          <label>
            <span>Role</span>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="primary" disabled={creating}>
            <Icon name="plus" size={16} />
            {creating ? "Creating…" : "Create"}
          </button>
        </form>
        {formError !== null && <p role="alert">{formError}</p>}
      </section>

      <section aria-label="All users">
        <h2>All users</h2>
        <div className="users-table-wrap">
          <table className="users-table">
            <caption className="visually-hidden">Users</caption>
            <thead>
              <tr>
                <th scope="col">Username</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="user-username">{u.username}</td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(event) =>
                        handleRoleChange(u.id, event.target.value as Role)
                      }
                      aria-label={`Role for ${u.username}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {roleLabel(r)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span
                      className={`user-status ${u.is_active ? "active" : "inactive"}`}
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u.id)}
                      disabled={u.id === currentUser?.userId}
                    >
                      <Icon name={u.is_active ? "pause" : "play"} size={14} />
                      {u.is_active ? "Deactivate" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
