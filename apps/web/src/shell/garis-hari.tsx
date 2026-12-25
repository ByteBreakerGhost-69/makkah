import { awalHari, jamMakkah, type NamaSalat, posisiMatahari, tanggalHijriah, waktuSalat } from '@makkah/geo'
import { useMemo } from 'react'
import { aturWaktu, useDunia } from '../dunia/keadaan.ts'

const HARI = 86_400_000
const [L, T] = [720, 84]
const CAKRAWALA = 56
const NAMA: Record<NamaSalat, string> = { subuh: 'Subuh', terbit: 'Terbit', zuhur: 'Zuhur', asar: 'Asar', magrib: 'Magrib', isya: 'Isya' }

const jam = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Riyadh' })
const tanggal = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Riyadh' })

export const formatJam = (waktu: number) => jam.format(waktu)
/** Matahari 90 derajat menyentuh tepi atas, dan malam yang dalam mendatar di bawah. */
const keY = (derajat: number) => (derajat >= 0 ? CAKRAWALA - (derajat / 90) * (CAKRAWALA - 6) : Math.min(T - 4, CAKRAWALA - derajat * 0.55))

/**
 * Lengkung matahari di Makkah pada hari itu, dengan waktu salat sebagai tandanya.
 * Menggesernya mengubah matahari di dunia 3D.
 */
export function GarisHari() {
  const waktu = useDunia((s) => s.waktu)
  const hidup = useDunia((s) => s.waktuHidup)
  const awal = awalHari(new Date(waktu)).getTime()

  const { lengkung, salat } = useMemo(() => {
    const titik = Array.from({ length: 97 }, (_, i) => {
      const { tinggi } = posisiMatahari(new Date(awal + (i / 96) * HARI))
      return `${((i / 96) * L).toFixed(1)},${keY(tinggi).toFixed(1)}`
    })
    return {
      lengkung: `M${titik.join('L')}`,
      salat: Object.entries(waktuSalat(new Date(awal + HARI / 2))) as [NamaSalat, Date][],
    }
  }, [awal])

  const x = (jamMakkah(new Date(waktu)) / 24) * L
  const y = keY(posisiMatahari(new Date(waktu)).tinggi)
  const menit = Math.round((waktu - awal) / 60_000)

  return (
    <div className="garis-hari">
      <div className="garis-hari-kepala">
        <p className="garis-hari-jam">{formatJam(waktu)}</p>
        <p>
          {tanggal.format(waktu)}
          <br />
          <span className="lirih">{tanggalHijriah(new Date(waktu))}</span>
        </p>
        <button type="button" className="tombol" aria-pressed={hidup} onClick={() => aturWaktu(Date.now(), true)}>
          Sekarang
        </button>
      </div>
      <div className="garis-hari-bidang">
        <svg viewBox={`0 0 ${L} ${T}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={`${lengkung}L${L},${CAKRAWALA}L0,${CAKRAWALA}Z`} className="siang" clipPath="url(#di-atas)" />
          <clipPath id="di-atas">
            <rect width={L} height={CAKRAWALA} />
          </clipPath>
          <path d={`M0,${CAKRAWALA}H${L}`} className="cakrawala" vectorEffect="non-scaling-stroke" />
          <path d={lengkung} className="lintasan" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="matahari" style={{ left: `${(x / L) * 100}%`, top: `${(y / T) * 100}%` }} />
        <input
          type="range"
          min={0}
          max={1439}
          step={1}
          value={menit}
          aria-label="Jam di Makkah"
          aria-valuetext={formatJam(waktu)}
          onChange={(e) => aturWaktu(awal + e.target.valueAsNumber * 60_000)}
        />
      </div>
      <ul className="salat">
        {salat.map(([nama, w]) => (
          <li key={nama} style={{ left: `${(jamMakkah(w) / 24) * 100}%` }}>
            <button type="button" onClick={() => aturWaktu(w.getTime())}>
              {NAMA[nama]}
              <span>{formatJam(w.getTime())}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="catatan">Waktu salat ini hasil perhitungan dengan sudut Umm al-Qura, bukan jadwal resmi.</p>
    </div>
  )
}
