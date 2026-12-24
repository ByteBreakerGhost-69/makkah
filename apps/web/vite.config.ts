import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Manifest dibaca scripts/cek-ukuran.ts, yang juga menegakkan batas ukuran.
  build: { manifest: true, chunkSizeWarningLimit: 2000 },
})
