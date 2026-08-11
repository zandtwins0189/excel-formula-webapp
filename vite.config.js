import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // allow tunnel hostnames when sharing the dev server temporarily
    allowedHosts: ['.loca.lt', '.trycloudflare.com'],
  },
})
