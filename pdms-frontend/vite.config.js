import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base:
    process.env.GITHUB_WORKFLOW === 'Deploy NORO to GitHub Pages'
      ? '/NORO/'
      : '/',
  plugins: [react()],
  server: {
    // Expose on all interfaces so the app is reachable from mobile/tablets
    // on the same network via your machine's local IP (e.g. 192.168.x.x:5173)
    host: true,
    port: 5173,
  },
  css: {
    // Inject CSS in a predictable order: global index.css first, then modules
    devSourcemap: true,
  },
})
