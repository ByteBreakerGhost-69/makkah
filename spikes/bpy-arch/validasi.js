// Pakai: node spikes/bpy-arch/validasi.js. Gagal bila ada GLB yang tidak lolos glTF Validator.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateBytes } from 'gltf-validator'

const folder = join(import.meta.dirname, 'keluaran')
let galat = 0
for (const nama of readdirSync(folder).filter((n) => n.endsWith('.glb'))) {
  const { issues, info } = await validateBytes(new Uint8Array(readFileSync(join(folder, nama))))
  galat += issues.numErrors
  console.log(`${nama}: ${issues.numErrors} galat, ${issues.numWarnings} peringatan, ${info.totalTriangleCount} segitiga`)
  for (const m of issues.messages) console.log(`  ${m.code} ${m.pointer ?? ''}`)
}
process.exit(galat > 0 ? 1 : 0)
