import { TEMPAT } from '@makkah/content'
import { useEffect, useRef } from 'react'
import { aturMode, bukaPanel, pergiKe, useDunia } from '../dunia/keadaan.ts'
import { titikMuncul } from '../dunia/muncul.ts'
import { formatJam } from './garis-hari.tsx'
import { IkonArah, IkonJalan, IkonKembali, IkonSetelan, IkonTempat, IkonTerbang } from './ikon.tsx'
import { formatJarak } from './jarak.ts'

/** Nama tempat terdekat dari posisi sekarang, untuk menjawab "saya di mana". */
function tempatTerdekat(x: number, z: number): string {
  if (Math.hypot(x, z) < 82) return 'Mataf'
  let terbaik = { nama: 'Makkah', d: 1500 }
  for (const t of TEMPAT) {
    const [px, , pz] = t.mode === 'jalan' ? t.mata : t.pandang
    const d = Math.hypot(px - x, pz - z)
    if (d < terbaik.d) terbaik = { nama: t.nama, d }
  }
  return terbaik.nama
}

function ArahKaabah() {
  const jarum = useRef<HTMLSpanElement>(null)
  // Jarum berputar sampai sepuluh kali per detik, jadi diubah langsung tanpa render ulang React.
  useEffect(
    () =>
      useDunia.subscribe((s, lalu) => {
        if (s.kamera !== lalu.kamera && s.kamera && jarum.current) jarum.current.style.rotate = `${s.kamera.arahKaabah}deg`
      }),
    [],
  )
  return (
    <span ref={jarum} className="jarum" style={{ rotate: `${useDunia.getState().kamera?.arahKaabah ?? 0}deg` }}>
      <IkonArah />
    </span>
  )
}

function Posisi() {
  const jarak = useDunia((s) => (s.kamera ? formatJarak(s.kamera.jarakKaabah) : ''))
  const tempat = useDunia((s) => (s.kamera ? tempatTerdekat(s.kamera.pose.x, s.kamera.pose.z) : ''))
  return (
    <p className="posisi">
      <ArahKaabah />
      <span>
        <strong>{tempat}</strong>
        <span className="lirih">{jarak} dari Ka'bah</span>
      </span>
    </p>
  )
}

export function Bilah() {
  const mode = useDunia((s) => s.kamera?.pose.mode ?? 'jalan')
  const waktu = useDunia((s) => formatJam(s.waktu))
  const panel = useDunia((s) => s.panel)
  const jauh = useDunia((s) => (s.kamera?.jarakKaabah ?? 0) > 90 || s.kamera?.pose.mode === 'terbang')
  const alih = (p: 'tempat' | 'waktu' | 'setelan') => () => bukaPanel(panel === p ? null : p)
  const terbang = mode !== 'jalan'

  function kembali() {
    const m = titikMuncul(innerWidth, innerHeight)
    void pergiKe(m.mata, m.pandang, 'jalan')
  }

  return (
    <nav className="bilah" data-ui aria-label="Kendali dunia">
      <button type="button" className="menu" aria-expanded={panel === 'tempat'} onClick={alih('tempat')}>
        <IkonTempat />
        <span>Tempat</span>
      </button>
      <Posisi />
      <div className="bilah-kanan">
        {jauh && (
          <button type="button" className="ke-kaabah" onClick={kembali}>
            <IkonKembali />
            <span>Ke Ka'bah</span>
          </button>
        )}
        <button type="button" onClick={() => aturMode(terbang ? 'jalan' : 'terbang')}>
          {terbang ? <IkonJalan /> : <IkonTerbang />}
          <span>{terbang ? 'Turun' : 'Naik'}</span>
        </button>
        <button type="button" className="jam" aria-expanded={panel === 'waktu'} aria-label={`Waktu di Makkah ${waktu}. Ubah waktu`} onClick={alih('waktu')}>
          <strong>{waktu}</strong>
          <span>Waktu</span>
        </button>
        <button type="button" aria-expanded={panel === 'setelan'} onClick={alih('setelan')}>
          <IkonSetelan />
          <span>Setelan</span>
        </button>
      </div>
    </nav>
  )
}
