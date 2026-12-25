import { expect, test } from 'vitest'
import { cariTempat, TEMPAT } from './tempat.ts'

/** Ejaan yang benar-benar diketik orang, termasuk salah ketik (PRD-40, AC-40.1). */
const KUERI: [string, string][] = [
  ["ka'bah", 'mataf'], ['kabah', 'mataf'], ['kaaba', 'mataf'], ['kakbah', 'mataf'], ['tawaf', 'mataf'], ['thawaf', 'mataf'],
  ['mataf', 'mataf'], ['mattaf', 'mataf'], ['haram', 'mataf'], ['hajar', 'hajar-aswad'], ['hajar aswat', 'hajar-aswad'],
  ['batu hitam', 'hajar-aswad'], ['makam ibrahim', 'maqam-ibrahim'], ['maqom', 'maqam-ibrahim'], ['ibrahim', 'maqam-ibrahim'],
  ['hijir ismail', 'hijr-ismail'], ['hatim', 'hijr-ismail'], ['hateem', 'hijr-ismail'], ['ismail', 'hijr-ismail'],
  ['riwak', 'riwaq'], ['serambi', 'riwaq'], ['king abdul aziz', 'gerbang-abdulaziz'], ['gerbang raja', 'gerbang-abdulaziz'],
  ['zamzam tower', 'menara-jam'], ['menara', 'menara-jam'], ['abraj', 'menara-jam'], ['clock tower', 'menara-jam'],
  ['jabal nur', 'jabal-nur'], ['gua hira', 'jabal-nur'], ['jabal noor', 'jabal-nur'], ['jabal sur', 'jabal-tsur'],
  ['gua tsur', 'jabal-tsur'], ['thaur', 'jabal-tsur'], ['jumrah', 'jamarat'], ['jamarot', 'jamarat'], ['aqabah', 'jamarat'],
  ['mina', 'mina'], ['tenda', 'mina'], ['muzdalifa', 'muzdalifah'], ['musdalifah', 'muzdalifah'], ['arafat', 'arafah'],
  ['wukuf', 'arafah'], ['jabal rahmah', 'arafah'], ['arofah', 'arafah'],
]

test('AC-40.1: ejaan dan salah ketik menemukan tempatnya di tiga teratas', () => {
  const gagal = KUERI.filter(([q, id]) => !cariTempat(q).slice(0, 3).some((t) => t.id === id))
  expect(gagal).toEqual([])
})

test('pencarian cepat, tidak menebak kueri asing, dan kosong berarti semua', () => {
  const mulai = performance.now()
  for (const [q] of KUERI) cariTempat(q)
  expect((performance.now() - mulai) / KUERI.length).toBeLessThan(5)
  expect(cariTempat('surabaya')).toEqual([])
  expect(cariTempat('  ')).toHaveLength(TEMPAT.length)
})

test('id tempat unik dan posisinya di dalam kota', () => {
  expect(new Set(TEMPAT.map((t) => t.id)).size).toBe(TEMPAT.length)
  for (const { mata } of TEMPAT) {
    expect(mata[0]).toBeGreaterThan(-13_700)
    expect(mata[0]).toBeLessThan(20_600)
  }
})
