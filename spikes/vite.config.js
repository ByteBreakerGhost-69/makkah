import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import { glb, tileset } from './webgpu-tiles/tile-uji.js'

// Semua tile dibuat lebih dulu supaya waktu muat kedua renderer bisa dibandingkan.
const folder = join(import.meta.dirname, 'webgpu-tiles/keluaran/tile')
mkdirSync(folder, { recursive: true })
for (let l = 0; l <= 4; l++) {
  for (let i = 0; i < 4 ** l; i++) {
    const [x, y] = [i % 2 ** l, Math.floor(i / 2 ** l)]
    const berkas = join(folder, `${l}-${x}-${y}.glb`)
    if (!existsSync(berkas)) writeFileSync(berkas, glb(l, x, y))
  }
}

export default defineConfig({
  root: import.meta.dirname,
  optimizeDeps: {
    entries: ['*/index.html'],
    include: ['three', 'three/webgpu', 'three/tsl', '3d-tiles-renderer/three', '3d-tiles-renderer/three/plugins'],
  },
  plugins: [
    {
      name: 'tile-uji',
      configureServer(server) {
        server.middlewares.use('/tile/', (req, res) => {
          const cocok = /\d+-\d+-\d+\.glb/.exec(req.url)
          if (!cocok) return res.setHeader('content-type', 'application/json').end(JSON.stringify(tileset()))
          res.end(readFileSync(join(folder, cocok[0])))
        })
      },
    },
  ],
})
