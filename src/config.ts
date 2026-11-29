// Base URL for the backend API.
// The evaluator supplies VITE_API_BASE_URL. Fall back to localhost for development.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000"
