import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['localhost', '.ts.net'],
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: ['localhost', '.ts.net'],
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
