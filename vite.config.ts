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
      // Forward all /api calls to the Odoo backend
      '/api': {
        target: 'http://127.0.0.1:8069',
        changeOrigin: true,
        secure: false,
      },
      // Forward WebSocket connections
      '/ws': {
        target: 'ws://127.0.0.1:8069',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
