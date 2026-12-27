import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // the moment prerendered clocks show until the page hydrates; the client and server builds must agree
  define: { __BUILD_DAY__: JSON.stringify(`${new Date().toISOString().slice(0, 10)}T10:00:00Z`) },
  build: {
    target: 'es2022',
    cssMinify: true,
    sourcemap: false,
    // three.js lives in its own lazily loaded chunk (the desk scene)
    chunkSizeWarningLimit: 700,
  },
})
