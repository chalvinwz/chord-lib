import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works at any GitHub Pages path (user.github.io/<repo>/).
// Routing uses the URL hash, so no server-side rewrites are needed.
export default defineConfig({
  base: './',
  plugins: [react()],
})
