import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Disebut di sini supaya server pengembangan tidak memuat ulang halaman saat menemukannya belakangan.
  optimizeDeps: {
    entries: ['index.html', '../../packages/engine/src/index.ts'],
    include: ['react', 'react-dom/client', 'zustand'],
  },
  // Manifest dibaca scripts/cek-ukuran.ts, yang juga menegakkan batas ukuran.
  build: { manifest: true, chunkSizeWarningLimit: 2000 },
})
