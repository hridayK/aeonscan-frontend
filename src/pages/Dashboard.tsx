import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import { getEvents } from "../api/events"
import { getStats } from "../api/stats"
import { useAuth } from "../auth/AuthContext"
import { Icon, type IconName } from "../components/Icon"
import type { PalletEvent, Stats } from "../types"
import "./Dashboard.css"

const COLS: string[] = ["A", "B", "C", "D", "E"]

const ALL_GRID_IDS: string[] = (() => {
  const ids: string[] = []
  for (let row = 1; row <= 5; row++) {
    for (const col of COLS) {
      ids.push(`${col}${row}`)
    }
  }
  return ids
})()

const PAGE_SIZE: number = 10

function formatTimestamp(iso: string): string {
  const d: Date = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString()
}

function StatCard({
  icon,
  label,
  value,
  tone,
  meta,
}: {
  icon: IconName
  label: string
  value: number
  tone: "occupied" | "free" | "neutral"
  meta: string
}): ReactNode {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="stat-card-top">
        <span className={`stat-icon ${tone}`}>
          <Icon name={icon} size={18} />
        </span>
        <span className="stat-label">{label}</span>
      </div>
      <span className="stat-value">{value}</span>
      <span className="stat-meta">{meta}</span>
    </div>
  )
}

export function DashboardPage(): ReactNode {
  const { token } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [action, setAction] = useState<string>("")
  const [locations, setLocations] = useState<string[]>([])
  const [showLocationGrid, setShowLocationGrid] = useState<boolean>(false)
  const [search, setSearch] = useState<string>("")
  const [debouncedSearch, setDebouncedSearch] = useState<string>("")
  const [userFilter, setUserFilter] = useState<string>("")
  const [dateFrom, setDateFrom] = useState<string>("")
  const [dateTo, setDateTo] = useState<string>("")
  const [page, setPage] = useState<number>(0)
  const [events, setEvents] = useState<PalletEvent[]>([])
  const [eventsError, setEventsError] = useState<string | null>(null)
  const [loadingEvents, setLoadingEvents] = useState<boolean>(false)

  useEffect(() => {
    let cancelled: boolean = false

    async function load(): Promise<void> {
      if (token === null) return
      try {
        const data: Stats = await getStats()
        if (!cancelled) {
          setStats(data)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load the dashboard.")
        }
      }
    }

    load()
    const interval: ReturnType<typeof setInterval> = setInterval(load, 30000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [token])

  useEffect(() => {
    const id: ReturnType<typeof setTimeout> = setTimeout(
      () => setDebouncedSearch(search),
      400,
    )
    return () => clearTimeout(id)
  }, [search])

  useEffect(() => {
    let cancelled: boolean = false

    async function loadEvents(): Promise<void> {
      if (token === null) return
      setLoadingEvents(true)
      try {
        const data: PalletEvent[] = await getEvents({
          action: action || undefined,
          locations: locations.length > 0 ? locations : undefined,
          search: debouncedSearch || undefined,
          user: userFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        })
        if (!cancelled) {
          setEvents(data)
          setEventsError(null)
        }
      } catch {
        if (!cancelled) {
          setEventsError("Failed to load events.")
        }
      } finally {
        if (!cancelled) {
          setLoadingEvents(false)
        }
      }
    }

    loadEvents()
    return () => {
      cancelled = true
    }
  }, [token, action, locations, debouncedSearch, userFilter, dateFrom, dateTo])

  useEffect(() => {
    setPage(0)
  }, [action, locations, debouncedSearch, userFilter, dateFrom, dateTo])

  const hasFilters: boolean =
    action !== "" ||
    locations.length > 0 ||
    search !== "" ||
    userFilter !== "" ||
    dateFrom !== "" ||
    dateTo !== ""

  const pageCount: number = Math.max(1, Math.ceil(events.length / PAGE_SIZE))
  const visibleEvents: PalletEvent[] = events.slice(
    page * PAGE_SIZE,
    (page + 1) * PAGE_SIZE,
  )

  function clearFilters(): void {
    setAction("")
    setLocations([])
    setSearch("")
    setUserFilter("")
    setDateFrom("")
    setDateTo("")
  }

  function toggleLocation(id: string): void {
    setLocations((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  function exportCsv(): void {
    const header: string[] = ["Time", "Action", "Pallet", "Location", "User"]
    const rows: string[][] = events.map((event) => [
      event.timestamp,
      event.action,
      event.pallet_number,
      event.location_grid_id,
      event.performed_by ?? "",
    ])
    const csv: string = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","),
      )
      .join("\n")
    const blob: Blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url: string = URL.createObjectURL(blob)
    const anchor: HTMLAnchorElement = document.createElement("a")
    anchor.href = url
    anchor.download = "pallet-events.csv"
    anchor.click()
    URL.revokeObjectURL(url)
  }

  if (stats === null) {
    return (
      <div className="dashboard-page">
        <h1>Dashboard</h1>
        {error !== null && <p role="alert">{error}</p>}
        <p>Loading…</p>
      </div>
    )
  }

  const occupiedPercent: number =
    stats.capacity > 0
      ? Math.round((stats.current_occupied / stats.capacity) * 100)
      : 0
  const freePercent: number =
    stats.capacity > 0
      ? Math.round((stats.current_free / stats.capacity) * 100)
      : 0

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Warehouse occupancy and pallet activity
          </p>
        </div>
        <span className="live-indicator">
          <span className="live-dot" aria-hidden="true" />
          Live data
        </span>
      </div>

      {error !== null && <p role="alert">{error}</p>}

      <section className="stat-cards" aria-label="Current occupancy">
        <StatCard
          icon="box"
          label="Occupied"
          value={stats.current_occupied}
          tone="occupied"
          meta={`${occupiedPercent}% of capacity in use`}
        />
        <StatCard
          icon="grid"
          label="Free"
          value={stats.current_free}
          tone="free"
          meta={`${freePercent}% of capacity available`}
        />
        <StatCard
          icon="layers"
          label="Capacity"
          value={stats.capacity}
          tone="neutral"
          meta="Total storage positions"
        />
      </section>

      <section
        className="panel chart-panel"
        aria-label="Occupancy over the past seven days"
      >
        <div className="panel-heading">
          <h2>Past seven days</h2>

          <ul className="chart-legend" aria-label="Chart legend">
          <li>
            <span className="swatch occupied" aria-hidden="true" />
            Occupied
          </li>
          <li>
            <span className="swatch free" aria-hidden="true" />
            Free
          </li>
          </ul>
        </div>

        <div
          className="chart"
          role="img"
          aria-label="Occupied and free storage over the past seven days"
        >
          {stats.history.map((point) => (
            <div
              className="chart-column"
              key={point.date}
              title={`${point.date}: ${point.occupied_count} occupied, ${point.free_count} free`}
            >
              <span className="chart-count">{point.occupied_count}</span>
              <div className="chart-bar">
                <div
                  className="bar-segment free"
                  style={{
                    height: `${(point.free_count / stats.capacity) * 100}%`,
                  }}
                />
                <div
                  className="bar-segment occupied"
                  style={{
                    height: `${(point.occupied_count / stats.capacity) * 100}%`,
                  }}
                />
              </div>
              <span className="chart-label">{point.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </section>

      <table className="visually-hidden">
        <caption>Occupancy over the past seven days</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Occupied</th>
            <th scope="col">Free</th>
          </tr>
        </thead>
        <tbody>
          {stats.history.map((point) => (
            <tr key={point.date}>
              <td>{point.date}</td>
              <td>{point.occupied_count}</td>
              <td>{point.free_count}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="panel events-section" aria-label="Pallet events">
        <div className="events-heading">
          <div>
            <h2>Pallet events</h2>
            <p className="section-subtitle">Recent load and unload activity</p>
          </div>
          <button
            type="button"
            className="export-button"
            onClick={exportCsv}
            disabled={events.length === 0}
          >
            <Icon name="download" size={16} />
            Export CSV
          </button>
        </div>

        <div className="event-filters">
          <label>
            <span>Action</span>
            <select
              value={action}
              onChange={(event) => setAction(event.target.value)}
            >
              <option value="">All</option>
              <option value="LOADED">Loaded</option>
              <option value="UNLOADED">Unloaded</option>
            </select>
          </label>
          <label className="event-search">
            <span>Search</span>
            <span className="filter-field">
              <Icon name="search" size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pallet number"
              />
            </span>
          </label>
          <label>
            <span>User</span>
            <input
              value={userFilter}
              onChange={(event) => setUserFilter(event.target.value)}
              placeholder="Username"
            />
          </label>
          <label>
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </label>
          <label>
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="location-toggle"
            aria-expanded={showLocationGrid}
            onClick={() => setShowLocationGrid((v) => !v)}
          >
            <Icon name="filter" size={16} />
            Location
            {locations.length > 0 && (
              <span className="location-count">{locations.length}</span>
            )}
          </button>
          {hasFilters && (
            <button type="button" className="clear-filters" onClick={clearFilters}>
              <Icon name="close" size={16} />
              Clear
            </button>
          )}
        </div>

        {showLocationGrid && (
          <fieldset className="location-filter">
            <legend>Select locations</legend>
            <div className="location-grid">
              {ALL_GRID_IDS.map((id) => {
                const isA1: boolean = id === "A1"
                const selected: boolean = locations.includes(id)
                return (
                  <button
                    key={id}
                    type="button"
                    className={`location-cell${selected ? " selected" : ""}${
                      isA1 ? " transfer" : ""
                    }`}
                    disabled={isA1}
                    aria-pressed={selected}
                    aria-label={`Location ${id}${isA1 ? ", transfer point" : ""}`}
                    onClick={() => toggleLocation(id)}
                  >
                    {id}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        {eventsError !== null && <p role="alert">{eventsError}</p>}

        {loadingEvents ? (
          <p className="empty">Loading events…</p>
        ) : events.length === 0 ? (
          <p className="empty">No events match the filters.</p>
        ) : (
          <>
            <div className="event-table-wrap">
              <table className="event-table">
                <caption className="visually-hidden">Pallet events</caption>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Action</th>
                    <th scope="col">Pallet</th>
                    <th scope="col">Location</th>
                    <th scope="col">User</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEvents.map((event) => (
                    <tr key={event.id}>
                      <td className="event-time">
                        {formatTimestamp(event.timestamp)}
                      </td>
                      <td>
                        <span
                          className={`event-badge ${event.action.toLowerCase()}`}
                        >
                          <Icon
                            name={event.action === "LOADED" ? "arrowUp" : "arrowDown"}
                            size={13}
                          />
                          {event.action === "LOADED" ? "Loaded" : "Unloaded"}
                        </span>
                      </td>
                      <td className="event-pallet">{event.pallet_number}</td>
                      <td>{event.location_grid_id}</td>
                      <td>{event.performed_by ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Events pagination">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <Icon name="chevronLeft" size={16} />
                  Previous
                </button>
                <span>
                  Page {page + 1} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={page >= pageCount - 1}
                >
                  Next
                  <Icon name="chevronRight" size={16} />
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  )
}
