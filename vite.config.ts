import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves this as a project site under /<repo>/, so the base
  // path is configurable via VITE_BASE_PATH. Local dev and same-origin builds
  // default to "/".
  base: process.env.VITE_BASE_PATH || '/',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    host: process.env.HOST || undefined,
    port: process.env.PORT ? Number(process.env.PORT) : undefined,
  },
})
