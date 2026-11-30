// Base URL for the backend API.
// The evaluator supplies VITE_API_BASE_URL. Fall back to localhost for development.
// Use "localhost" (not 127.0.0.1) so the HttpOnly refresh cookie is same-site
// and sent by the browser during local development.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
