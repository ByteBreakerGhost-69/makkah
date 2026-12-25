import { Dunia } from './dunia/dunia.tsx'
import { useDunia } from './dunia/keadaan.ts'
import { Kredit } from './kredit.tsx'
import { Bilah } from './shell/bilah.tsx'
import { GarisHari } from './shell/garis-hari.tsx'
import { Lembar } from './shell/lembar.tsx'
import { Muat } from './shell/muat.tsx'
import { Petunjuk } from './shell/petunjuk.tsx'
import { PanelSetelan } from './shell/setelan.tsx'
import { PanelTempat } from './shell/tempat.tsx'
import { PanelTitik, TitikDunia } from './shell/titik.tsx'

function PanelAktif() {
  const panel = useDunia((s) => s.panel)
  if (panel === null) return null
  if (panel === 'tempat') return <PanelTempat />
  if (panel === 'setelan') return <PanelSetelan />
  if (panel === 'waktu') {
    return (
      <Lembar judul="Waktu di Makkah" jenis="waktu">
        <GarisHari />
      </Lembar>
    )
  }
  return <PanelTitik key={panel.hotspot} id={panel.hotspot} />
}

function Jaringan() {
  const putus = useDunia((s) => s.putus)
  return putus ? (
    <p className="jaringan" role="status">
      Koneksi terputus. Dunia yang sudah dimuat tetap bisa dijelajahi, sisanya dicoba lagi otomatis.
    </p>
  ) : null
}

export function App() {
  const tahap = useDunia((s) => s.tahap)
  const menepi = useDunia((s) => s.menepi)
  return (
    <div className="dunia" data-tahap={tahap} data-menepi={menepi}>
      {tahap !== 'gagal' && <Dunia />}
      {tahap === 'siap' && (
        <main>
          <h1 className="hanya-pembaca">Makkah 1:1</h1>
          <TitikDunia />
          <PanelAktif />
          <Petunjuk />
          <Jaringan />
          <Bilah />
        </main>
      )}
      <Muat />
      {tahap !== 'gagal' && <Kredit />}
    </div>
  )
}
