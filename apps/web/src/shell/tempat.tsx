import { cariTempat, type Tempat } from '@makkah/content'
import { useId, useMemo, useState } from 'react'
import { bukaPanel, pergiKe, useDunia } from '../dunia/keadaan.ts'
import { titikMuncul } from '../dunia/muncul.ts'
import { IkonCari } from './ikon.tsx'
import { formatJarak } from './jarak.ts'
import { Lembar } from './lembar.tsx'

function pergi(t: Tempat) {
  // Mataf memakai titik muncul yang komposisinya sudah disesuaikan dengan bentuk layar.
  const m = t.id === 'mataf' ? titikMuncul(innerWidth, innerHeight) : t
  void pergiKe(m.mata, m.pandang, t.mode)
  if (innerWidth < 800) bukaPanel(null)
}

export function PanelTempat() {
  const [kueri, setKueri] = useState('')
  const id = useId()
  const hasil = useMemo(() => cariTempat(kueri), [kueri])
  // Jarak dihitung dari tempat berdiri saat lembar dibuka, supaya urutan bacanya tidak bergerak.
  const [asal] = useState(() => useDunia.getState().kamera?.pose ?? { x: 0, z: 0 })
  const kawasan = kueri ? ['Hasil'] : [...new Set(hasil.map((t) => t.kawasan))]

  return (
    <Lembar judul="Tempat" jenis="tempat">
      <form
        role="search"
        className="cari"
        onSubmit={(e) => {
          e.preventDefault()
          if (hasil[0]) pergi(hasil[0])
        }}
      >
        <IkonCari />
        <label htmlFor={id} className="hanya-pembaca">
          Cari tempat
        </label>
        <input id={id} type="search" value={kueri} placeholder="Cari, misalnya Arafah" autoComplete="off" onChange={(e) => setKueri(e.target.value)} />
      </form>
      <p className="hanya-pembaca" role="status">
        {kueri ? `${hasil.length} tempat ditemukan` : ''}
      </p>
      {hasil.length === 0 && (
        <p className="kosong">
          Tidak ada tempat yang cocok dengan “{kueri}”. Coba nama kawasan, misalnya Mina atau Muzdalifah.
        </p>
      )}
      {kawasan.map((k) => (
        <div key={k} className="kawasan">
          {!kueri && <h3>{k}</h3>}
          <ul>
            {hasil
              .filter((t) => kueri || t.kawasan === k)
              .map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => pergi(t)}>
                    <span className="nama">
                      {t.nama}
                      <span lang="ar" dir="rtl">
                        {t.arab}
                      </span>
                    </span>
                    <span className="lirih">{t.keterangan}</span>
                    <span className="jarak">{formatJarak(Math.hypot(t.pandang[0] - asal.x, t.pandang[2] - asal.z))}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </Lembar>
  )
}
