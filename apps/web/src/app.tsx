import { useState } from 'react'
import { Kanvas, type Keadaan } from './kanvas.tsx'
import { Kredit } from './kredit.tsx'

const PESAN: Record<Keadaan, string> = {
  memuat: 'Memuat adegan…',
  siap: 'Kubus uji, sisi 1 meter',
  gagal: 'Adegan 3D tidak bisa dibuka. Perbarui browser atau aktifkan akselerasi grafis.',
}

export function App() {
  const [keadaan, setKeadaan] = useState<Keadaan>('memuat')
  return (
    <main className="dunia" data-keadaan={keadaan}>
      <Kanvas onKeadaan={setKeadaan} />
      <footer>
        <p role="status">{PESAN[keadaan]}</p>
        <Kredit />
      </footer>
    </main>
  )
}
