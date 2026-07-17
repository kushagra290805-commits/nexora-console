import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // Forward all /api calls to Odoo — eliminates CORS in dev
      '/api': {
        target: 'http://localhost:8069',
        changeOrigin: true,
        secure: false,
      },
      // Forward /web calls (Odoo session cookie handshake)
      '/web': {
        target: 'http://localhost:8069',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
