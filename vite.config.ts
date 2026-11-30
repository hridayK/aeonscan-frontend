import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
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
