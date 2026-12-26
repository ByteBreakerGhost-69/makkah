import type { Kerumunan, TingkatKualitas } from '@makkah/engine'
import { useState } from 'react'
import { baca, simpan } from '../dunia/ingatan.ts'
import { ambilEngine, aturKualitas, useDunia } from '../dunia/keadaan.ts'
import { Lembar } from './lembar.tsx'

const KUALITAS: [TingkatKualitas | 'otomatis', string, string][] = [
  ['otomatis', 'Otomatis', 'Turun sendiri bila perangkat tersendat'],
  ['rendah', 'Ringan', 'Hemat baterai dan memori'],
  ['sedang', 'Sedang', 'Untuk kebanyakan HP'],
  ['tinggi', 'Tinggi', 'Untuk laptop'],
  ['ultra', 'Tertinggi', 'Untuk kartu grafis khusus'],
]

const JAMAAH: [Kerumunan, string][] = [
  ['kosong', 'Kosong'],
  ['lengang', 'Lengang'],
  ['ramai', 'Ramai'],
]

export function PanelSetelan() {
  const kualitas = useDunia((s) => s.kualitas)
  const otomatis = useDunia((s) => s.kualitasOtomatis)
  const [hemat, setHemat] = useState(() => baca().kurangiGerak ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [debu, setDebu] = useState(0.2)
  const [ramai, setRamai] = useState<Kerumunan>(() => baca().jamaah ?? 'lengang')
  const terpilih = otomatis ? 'otomatis' : kualitas

  return (
    <Lembar judul="Setelan" jenis="setelan">
      <fieldset>
        <legend>Kualitas gambar</legend>
        {KUALITAS.map(([nilai, nama, untuk]) => (
          <label key={nilai} className="pilihan">
            <input
              type="radio"
              name="kualitas"
              checked={terpilih === nilai}
              onChange={() => {
                aturKualitas(nilai)
                simpan({ kualitas: nilai === 'otomatis' ? null : nilai })
              }}
            />
            <span>
              {nama}
              <span className="lirih">{untuk}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Jamaah di Mataf</legend>
        <div className="sebaris">
          {JAMAAH.map(([nilai, nama]) => (
            <label key={nilai} className="pilihan">
              <input
                type="radio"
                name="jamaah"
                checked={ramai === nilai}
                onChange={() => {
                  setRamai(nilai)
                  simpan({ jamaah: nilai })
                  ambilEngine()?.perintah({ jenis: 'jamaah', ramai: nilai })
                }}
              />
              <span>{nama}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Gerak</legend>
        <label className="pilihan">
          <input
            type="checkbox"
            checked={hemat}
            onChange={(e) => {
              setHemat(e.target.checked)
              simpan({ kurangiGerak: e.target.checked })
              ambilEngine()?.perintah({ jenis: 'kurangiGerak', nilai: e.target.checked })
            }}
          />
          <span>
            Kurangi gerak kamera
            <span className="lirih">Pindah tempat tanpa melayang. Pilih ini bila mudah pusing.</span>
          </span>
        </label>
      </fieldset>
      <fieldset>
        <legend>Udara</legend>
        <label className="geser">
          <span>Debu</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={debu}
            aria-valuetext={debu < 0.15 ? 'jernih' : debu < 0.5 ? 'biasa' : 'berdebu'}
            onChange={(e) => {
              setDebu(e.target.valueAsNumber)
              ambilEngine()?.perintah({ jenis: 'debu', nilai: e.target.valueAsNumber })
            }}
          />
        </label>
      </fieldset>
      <div className="tentang">
        <p>
          Makkah 1:1 adalah tiruan tempat untuk belajar mengenal jalan dan jarak. Ini bukan ibadah, dan tidak menggantikan
          umrah atau haji.
        </p>
        <p>
          <a href="/akurasi">Seberapa akurat?</a> <a href="/atribusi">Sumber data dan lisensi</a>
        </p>
      </div>
    </Lembar>
  )
}
