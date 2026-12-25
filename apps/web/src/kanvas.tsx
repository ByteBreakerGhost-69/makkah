import type { EngineBridge } from '@makkah/engine'
import { useEffect, useRef } from 'react'

export type Keadaan = 'memuat' | 'siap' | 'gagal'

const AWAL = { x: 34, y: 1.6, z: 52, arah: 327, sudut: 4, mode: 'jalan' } as const

export function Kanvas({ onKeadaan }: { onKeadaan: (keadaan: Keadaan) => void }) {
  const wadah = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let batal = false
    let engine: EngineBridge | undefined

    async function mulai() {
      const { buatEngine, dariUrl } = await import('@makkah/engine')
      if (batal || !wadah.current) return
      const q = new URLSearchParams(location.search)
      const e = await buatEngine(wadah.current, {
        dunia: '/dunia/',
        pose: dariUrl(location.hash) ?? AWAL,
        waktu: q.has('waktu') ? Date.parse(q.get('waktu')!) : Date.now(),
        harness: q.has('harness'),
        paksaWebGL: q.has('webgl'),
        ...(q.has('kualitas') ? { tingkat: q.get('kualitas') as 'sedang' } : {}),
      })
      if (batal) return e.dispose()
      engine = e
      if (q.has('harness')) Object.assign(window, { engine: e })
      e.pada((event) => {
        if (event.jenis === 'siap') onKeadaan('siap')
      })
    }

    mulai().catch((galat: unknown) => {
      console.error(galat)
      if (!batal) onKeadaan('gagal')
    })
    return () => {
      batal = true
      engine?.dispose()
    }
  }, [onKeadaan])

  return <div ref={wadah} className="kanvas" />
}
