import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The backend's CORS config allows http://localhost:3000, so the dev server runs there.
// /api calls are proxied to Spring Boot; override the target with VITE_API_PROXY if needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY ?? 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
})
