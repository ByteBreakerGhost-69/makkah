import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'

const akar = resolve(import.meta.dirname, '../..')
const oxlint = join(akar, 'node_modules/oxlint/bin/oxlint')
let kotak: string

// Diuji di folder sementara supaya tidak mengganggu lint yang berjalan bersamaan.
beforeAll(() => {
  kotak = mkdtempSync(join(tmpdir(), 'makkah-lint-'))
  copyFileSync(join(akar, '.oxlintrc.json'), join(kotak, '.oxlintrc.json'))
})
afterAll(() => rmSync(kotak, { recursive: true, force: true }))

function lint(berkas: string, isi: string) {
  const tujuan = join(kotak, berkas)
  mkdirSync(dirname(tujuan), { recursive: true })
  writeFileSync(tujuan, isi)
  // Format dikunci: di GitHub Actions oxlint beralih ke format tanpa teks bantuan.
  const hasil = spawnSync(process.execPath, [oxlint, '--format=default', berkas], {
    cwd: kotak,
    encoding: 'utf8',
  })
  return { kode: hasil.status, keluaran: hasil.stdout + hasil.stderr }
}

test.each([
  ['packages/engine/src/a.ts', "import React from 'react'\nexport const a = React\n", 'EngineBridge'],
  ['packages/engine/src/b.ts', "import { jsx } from 'react/jsx-runtime'\nexport const b = jsx\n", 'EngineBridge'],
  ['apps/web/src/c.ts', "import { Mesh } from 'three'\nexport const c = Mesh\n", 'EngineBridge'],
])('%s menolak impor terlarang', (berkas, isi, pesan) => {
  const { kode, keluaran } = lint(berkas, isi)
  expect(keluaran).toContain('no-restricted-imports')
  expect(keluaran).toContain(pesan)
  expect(kode).not.toBe(0)
})

test('impor yang sah tetap lulus', () => {
  const { kode, keluaran } = lint(
    'packages/engine/src/d.ts',
    "import { Mesh } from 'three'\nexport const d = Mesh\n",
  )
  expect(keluaran).not.toContain('no-restricted-imports')
  expect(kode).toBe(0)
})
