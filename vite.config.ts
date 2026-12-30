import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the same build works at `/` (Grok Build / local preview)
// and at `/LearnBlox/` (GitHub Pages project sites).
export default defineConfig({
  plugins: [react()],
  base: './',
})
