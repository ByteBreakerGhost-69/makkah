import { useEffect, useState } from 'react'
import { aturKualitas, useDunia } from '../dunia/keadaan.ts'
import { TurDiam } from './tur-diam.tsx'

const mb = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Poster dari titik muncul yang sama, lalu memudar ke dunia 3D di pose yang sama. */
export function Muat() {
  const tahap = useDunia((s) => s.tahap)
  const byte = useDunia((s) => s.byte)
  const lama = useDunia((s) => s.lama)
  const [hilang, setHilang] = useState(false)

  useEffect(() => {
    if (tahap !== 'siap') return
    const t = setTimeout(() => setHilang(true), 1200)
    return () => clearTimeout(t)
  }, [tahap])

  if (tahap === 'gagal') return <TurDiam />
  if (hilang) return null
  return (
    <div className="muat" data-siap={tahap === 'siap'}>
      <picture>
        <source media="(orientation: portrait)" srcSet="/poster-potret.webp" />
        <img src="/poster-lanskap.webp" alt="Ka'bah dilihat dari tepi Mataf, dengan menara jam di belakangnya" fetchPriority="high" />
      </picture>
      <div className="muat-teks">
        <h1>Makkah 1:1</h1>
        <p>Berdirilah di Mataf, dan kenali jalannya sebelum berangkat.</p>
        <p className="muat-angka" role="status">
          {tahap === 'terputus' ? 'Unduhan terhenti. Periksa sambungan internet Anda.' : tahap === 'siap' ? 'Siap' : byte > 0 ? `Memuat, ${mb.format(byte / 1e6)} MB` : 'Menyiapkan'}
        </p>
        {tahap === 'terputus' && (
          <button type="button" className="tombol" onClick={() => location.reload()}>
            Coba lagi
          </button>
        )}
        {lama && tahap === 'memuat' && (
          <button type="button" className="tombol" onClick={() => aturKualitas('rendah')}>
            Pakai mode ringan
          </button>
        )}
      </div>
    </div>
  )
}
