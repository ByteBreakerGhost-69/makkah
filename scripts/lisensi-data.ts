// Membangkitkan LISENSI-DATA.md dari data/sumber.json. Jalankan: pnpm lisensi
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { skemaBerkasSumber, type Sumber } from '../packages/shared/src/schema/sumber.ts'

const ya = (nilai: boolean) => (nilai ? 'ya' : 'tidak')

function bagian(s: Sumber): string {
  return [
    `### ${s.nama}`,
    '',
    `- ID: \`${s.id}\``,
    `- Situs: <${s.url}>`,
    `- Lisensi: [${s.lisensi}](${s.lisensi_url})`,
    `- Boleh komersial: ${ya(s.boleh_komersial)}. Turunan wajib berlisensi sama: ${ya(s.share_alike)}.`,
    `- Diambil: ${s.tanggal_ambil ?? 'belum'}${s.sha256 ? `, sha256 \`${s.sha256}\`` : ''}`,
    ...(s.catatan ? [`- Catatan: ${s.catatan}`] : []),
    ...(s.atribusi.length > 0 ? ['', ...s.atribusi.flatMap((a) => [`> ${a}`, '>']).slice(0, -1)] : []),
  ].join('\n')
}

export function buatLisensi(sumber: Sumber[]): string {
  return `${[
    '# Lisensi data',
    'Dibangkitkan dari `data/sumber.json` dengan `pnpm lisensi`. Jangan disunting langsung.',
    'Berkas ini mencatat lisensi data pihak ketiga. Ini bukan nasihat hukum. Tafsir ODbL perlu dicek ahli hukum sebelum kontrak travel pertama.',
    '## Dipakai',
    ...sumber.filter((s) => s.dipakai).map(bagian),
    '## Dilarang sebagai bahan',
    ...sumber.filter((s) => !s.dipakai).map(bagian),
  ].join('\n\n')}\n`
}

if (import.meta.main) {
  const akar = resolve(import.meta.dirname, '..')
  const { sumber } = skemaBerkasSumber.parse(JSON.parse(readFileSync(join(akar, 'data/sumber.json'), 'utf8')))
  writeFileSync(join(akar, 'LISENSI-DATA.md'), buatLisensi(sumber))
}
