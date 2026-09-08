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
      // Phase 47.31 (ADR-0082): the FastAPI BFF is the canonical headless
      // API boundary. All /api and /ws traffic routes through it; the BFF
      // delegates to the existing canonical Odoo service owners
      // (BuilderSessionService, GitService, WorkspaceFileService, ...).
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      // Forward WebSocket connections to the BFF's /ws/events hub.
      '/ws': {
        target: 'ws://127.0.0.1:8000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
