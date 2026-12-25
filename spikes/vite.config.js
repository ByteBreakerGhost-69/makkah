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

/** Dibuat oleh `python -m terrain.build` (PRD-07). */
const terrain = join(import.meta.dirname, '../pipeline/out/terrain')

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
        server.middlewares.use('/terrain-out/', (req, res) => {
          const nama = /^\/?(tileset\.json|\d+-\d+-\d+\.glb)/.exec(req.url)?.[1]
          const berkas = nama && join(terrain, nama)
          if (!berkas || !existsSync(berkas)) return res.writeHead(404).end()
          res.end(readFileSync(berkas))
        })
        server.middlewares.use('/tile/', (req, res) => {
          const cocok = /\d+-\d+-\d+\.glb/.exec(req.url)
          if (!cocok) return res.setHeader('content-type', 'application/json').end(JSON.stringify(tileset()))
          res.end(readFileSync(join(folder, cocok[0])))
        })
      },
    },
  ],
})
