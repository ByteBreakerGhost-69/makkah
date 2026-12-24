import type { EngineBridge } from '@makkah/engine'
import { useEffect, useRef } from 'react'

export type Keadaan = 'memuat' | 'siap' | 'gagal'

export function Kanvas({ onKeadaan }: { onKeadaan: (keadaan: Keadaan) => void }) {
  const wadah = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let batal = false
    let engine: EngineBridge | undefined
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)')
    const aturGerak = () => engine?.perintah({ jenis: kurangiGerak.matches ? 'jeda' : 'lanjut' })

    async function mulai() {
      // Engine dimuat terpisah supaya halaman tampil lebih dulu.
      const { buatEngine } = await import('@makkah/engine')
      if (batal || !wadah.current) return
      engine = buatEngine(wadah.current)
      engine.pada((event) => onKeadaan(event.jenis))
      aturGerak()
    }

    mulai().catch((galat: unknown) => {
      console.error(galat)
      if (!batal) onKeadaan('gagal')
    })
    kurangiGerak.addEventListener('change', aturGerak)

    return () => {
      batal = true
      kurangiGerak.removeEventListener('change', aturGerak)
      engine?.dispose()
    }
  }, [onKeadaan])

  return <div ref={wadah} className="kanvas" role="img" aria-label="Kubus uji di atas lantai berpetak" />
}
