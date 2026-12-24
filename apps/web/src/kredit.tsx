import { sumberDipakai } from '@makkah/shared'

const RINGKAS = [...new Set(sumberDipakai.map((s) => s.atribusi_singkat))].join(' · ')

/** Kredit data untuk sudut layar. Tautannya membuka atribusi lengkap. */
export function Kredit() {
  return (
    <a className="kredit" href="/atribusi">
      Data: <span lang="en">{RINGKAS}</span>
    </a>
  )
}
