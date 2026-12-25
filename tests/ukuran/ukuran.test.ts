import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import tapak from '../../data/kaaba-tapak.json' with { type: 'json' }
import { skemaBerkasUkuran, type Ukuran } from '../../packages/shared/src/schema/ukuran.ts'
import { buatPembaca, daftarUkuran, ukuran } from '../../packages/shared/src/ukuran.ts'
import { periksaUkuran } from '../../scripts/cek-ukuran-landmark.ts'

const repo = resolve(import.meta.dirname, '../..')
const berkas = skemaBerkasUkuran.parse(JSON.parse(readFileSync(join(repo, 'data/ukuran.json'), 'utf8')))
let akar: string

beforeEach(() => {
  akar = mkdtempSync(join(tmpdir(), 'makkah-ukuran-'))
  for (const folder of ['data', 'docs', 'packages/engine/src']) mkdirSync(join(akar, folder), { recursive: true })
  cpSync(join(repo, 'docs/ukuran-konflik.md'), join(akar, 'docs/ukuran-konflik.md'))
  tulis({})
})
afterEach(() => rmSync(akar, { recursive: true, force: true }))

/** Menulis registri dengan satu entri yang diubah. */
function tulis(ubah: Partial<Ukuran> & { id?: string }) {
  const daftar = berkas.ukuran.map((u) => (u.id === ubah.id ? { ...u, ...ubah } : u))
  writeFileSync(join(akar, 'data/ukuran.json'), JSON.stringify({ ...berkas, ukuran: daftar }))
}

test('registri proyek sah', () => {
  expect(periksaUkuran(repo)).toEqual([])
})

test('AC-05.1: angka bersumber tanpa URL ditolak', () => {
  tulis({ id: 'abraj.jam', sumber: [] })
  expect(periksaUkuran(akar)).toEqual([expect.stringContaining('abraj.jam: status bersumber wajib punya sumber')])
})

test('AC-05.2: konflik wajib punya nilai lain, alasan, dan penjelasan di dokumen', () => {
  for (const u of berkas.ukuran.filter(({ status }) => status === 'konflik')) {
    expect(u.nilai, u.id).not.toBeNull()
    expect(u.nilai_lain.length, u.id).toBeGreaterThan(0)
  }
  tulis({ id: 'kaaba.tinggi', nilai_lain: [] })
  expect(periksaUkuran(akar)[0]).toContain('kaaba.tinggi: konflik wajib menyebut nilai_lain')
  tulis({})
  writeFileSync(join(akar, 'docs/ukuran-konflik.md'), '')
  expect(periksaUkuran(akar)).toContain('docs/ukuran-konflik.md: alasan untuk "kaaba.tinggi" belum ditulis')
})

test('AC-05.3: segi empat Ka\'bah menutup di bawah 1 cm dan sudutnya 88 sampai 93 derajat', () => {
  const { hajar_aswad, iraqi, syami, yamani } = tapak.sudut
  const sudut = [hajar_aswad, iraqi, syami, yamani]
  const sisi = ['hajar_aswad_iraqi', 'iraqi_syami', 'syami_yamani', 'yamani_hajar_aswad']
  for (const [i, a] of sudut.entries()) {
    const b = sudut[(i + 1) % 4]!
    const c = sudut[(i + 3) % 4]!
    const [ab, ac] = [{ u: b.u - a.u, v: b.v - a.v }, { u: c.u - a.u, v: c.v - a.v }]
    expect(Math.abs(Math.hypot(ab.u, ab.v) - ukuran(`kaaba.sisi_${sisi[i]}`)), sisi[i]).toBeLessThan(0.01)
    const cos = (ab.u * ac.u + ab.v * ac.v) / Math.hypot(ab.u, ab.v) / Math.hypot(ac.u, ac.v)
    const derajat = (Math.acos(cos) * 180) / Math.PI
    expect(derajat).toBeGreaterThan(88)
    expect(derajat).toBeLessThan(93)
  }
})

test('AC-05.4: pembaca mengikuti isi JSON', () => {
  const ubah = berkas.ukuran.map((u) => (u.id === 'abraj.jam' ? { ...u, nilai: 123 } : u))
  expect(buatPembaca(berkas.ukuran).ukuran('abraj.jam')).toBe(601)
  expect(buatPembaca(ubah).ukuran('abraj.jam')).toBe(123)
})

test('pembaca menolak id salah, nilai kosong, dan bentuk yang tertukar', () => {
  expect(() => ukuran('kaaba.lebar')).toThrow('tidak ada di data/ukuran.json')
  expect(() => ukuran('mina.modul_tenda_panjang')).toThrow('pakai daftarUkuran')
  expect(daftarUkuran('mina.modul_tenda_panjang')).toEqual([6, 8, 12])
  const kosong = { ...berkas.ukuran[0]!, nilai: null, status: 'perlu_verifikasi' as const }
  expect(() => buatPembaca([kosong]).ukuran(kosong.id)).toThrow('belum punya nilai')
})

test('kode yang memakai id ukuran tak dikenal menggagalkan pemeriksaan', () => {
  writeFileSync(join(akar, 'packages/engine/src/a.ts'), "export const a = ukuran('kaaba.salah') + ukuran('kaaba.tinggi')")
  expect(periksaUkuran(akar)).toEqual([expect.stringContaining('ukuran "kaaba.salah" tidak ada')])
})
