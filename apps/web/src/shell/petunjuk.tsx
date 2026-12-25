import { useEffect, useRef, useState } from 'react'
import { baca, simpan } from '../dunia/ingatan.ts'
import { useDunia } from '../dunia/keadaan.ts'

type Langkah = 'toleh' | 'jalan' | 'tempat'
const URUT: Langkah[] = ['toleh', 'jalan', 'tempat']

const sentuh = () => window.matchMedia('(pointer: coarse)').matches

/** Tiga petunjuk singkat. Masing-masing hilang begitu dilakukan, dan tidak muncul lagi di kunjungan berikutnya. */
export function Petunjuk() {
  const siap = useDunia((s) => s.tahap === 'siap')
  const [langkah, setLangkah] = useState<Langkah | null>(() => (baca().pernahDatang ? null : 'toleh'))
  const mulai = useRef<{ arah: number; x: number; z: number } | null>(null)

  useEffect(() => {
    if (!siap || !langkah) return
    mulai.current = null
    const maju = () =>
      setLangkah((l) => {
        const lanjut = l ? (URUT[URUT.indexOf(l) + 1] ?? null) : null
        if (!lanjut) simpan({ pernahDatang: true })
        return lanjut
      })
    return useDunia.subscribe((s) => {
      const p = s.kamera?.pose
      if (langkah === 'tempat' && s.panel === 'tempat') return maju()
      if (!p) return
      mulai.current ??= { arah: p.arah, x: p.x, z: p.z }
      const beda = Math.abs(((p.arah - mulai.current.arah + 540) % 360) - 180)
      if (langkah === 'toleh' && beda > 18) maju()
      if (langkah === 'jalan' && Math.hypot(p.x - mulai.current.x, p.z - mulai.current.z) > 1.5) maju()
    })
  }, [siap, langkah])

  if (!siap || !langkah) return null
  const teks = {
    toleh: sentuh() ? 'Geser layar untuk menoleh' : 'Seret untuk menoleh',
    jalan: sentuh() ? 'Ketuk lantai untuk berjalan ke sana' : 'Klik lantai untuk berjalan ke sana, atau pakai tombol W A S D',
    tempat: 'Buka Tempat untuk pindah ke bagian lain kota',
  }[langkah]

  return (
    <div className="petunjuk" data-ui role="status">
      <p>{teks}</p>
      <button
        type="button"
        onClick={() => {
          simpan({ pernahDatang: true })
          setLangkah(null)
        }}
      >
        Lewati
      </button>
    </div>
  )
}
