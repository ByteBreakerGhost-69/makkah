import { useState } from 'react'
import { Kanvas, type Keadaan } from './kanvas.tsx'

const PESAN: Record<Keadaan, string> = {
  memuat: 'Memuat adegan…',
  siap: 'Kubus uji, sisi 1 meter',
  gagal: 'Adegan 3D tidak bisa dibuka. Perbarui browser atau aktifkan akselerasi grafis.',
}

export function App() {
  const [keadaan, setKeadaan] = useState<Keadaan>('memuat')
  return (
    <main data-keadaan={keadaan}>
      <Kanvas onKeadaan={setKeadaan} />
      <p role="status">{PESAN[keadaan]}</p>
    </main>
  )
}
