import { HOTSPOT, type Hotspot } from '@makkah/content'
import { infoUkuran, TINGKAT } from '@makkah/shared'
import { useEffect, useRef } from 'react'
import { ambilEngine, bukaPanel, useDunia } from '../dunia/keadaan.ts'
import { formatAngka } from './jarak.ts'
import { Lembar } from './lembar.tsx'

const MAKS_TAMPAK = innerWidth < 800 ? 4 : 6
/** Titik yang berdekatan di layar tidak ditumpuk. */
const SELA = innerWidth < 800 ? 84 : 72

const ARTI = {
  A: 'Terukur. Mengikuti ukuran yang bersumber.',
  B: 'Dari data peta terbuka. Bisa meleset sampai beberapa meter.',
  C: 'Rekonstruksi. Bentuk atau letaknya perkiraan.',
}

/** Titik penjelasan yang menempel di dunia. Posisinya diubah langsung di DOM, tanpa render ulang. */
export function TitikDunia() {
  const wadah = useRef<HTMLUListElement>(null)

  useEffect(() => {
    let id = 0
    let lalu = ''
    const gambar = () => {
      id = requestAnimationFrame(gambar)
      const engine = ambilEngine()
      const { kamera, tahap, panel } = useDunia.getState()
      const el = wadah.current
      if (!engine || !el || !kamera || tahap !== 'siap') return
      const terbang = kamera.pose.mode !== 'jalan'
      const tampak: { h: Hotspot; x: number; y: number; jarak: number }[] = []
      const calon = HOTSPOT.flatMap((h) => {
        const l = engine.keLayar(...h.posisi)
        return l && l.jarak > (h.tampak_mulai_m ?? 0) && l.jarak < h.tampak_dari_m * (terbang ? 1.6 : 1) ? [{ h, ...l }] : []
      }).toSorted((a, b) => a.jarak - b.jarak)
      for (const c of calon) {
        if (tampak.length >= MAKS_TAMPAK) break
        if (tampak.every((t) => Math.hypot(t.x - c.x, t.y - c.y) > SELA)) tampak.push(c)
      }
      const kini = tampak.map((t) => `${t.h.id}${t.x.toFixed(1)},${t.y.toFixed(1)}`).join() + (panel ? 'p' : '')
      if (kini === lalu) return
      lalu = kini
      for (const li of el.children as HTMLCollectionOf<HTMLElement>) {
        const t = tampak.find((v) => v.h.id === li.dataset.id)
        li.hidden = !t
        if (!t) continue
        li.style.translate = `${t.x.toFixed(1)}px ${t.y.toFixed(1)}px`
        // Label berpindah ke kiri titik bila tidak muat di kanan layar.
        li.dataset.sisi = t.x > innerWidth - 150 ? 'kiri' : 'kanan'
      }
    }
    id = requestAnimationFrame(gambar)
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <ul ref={wadah} className="titik-dunia" data-ui aria-label="Penjelasan di sekitar Anda">
      {HOTSPOT.map((h) => (
        <li key={h.id} data-id={h.id} hidden>
          <button type="button" onClick={() => bukaPanel({ hotspot: h.id })}>
            <span className="bulat" aria-hidden="true" />
            <span className="label">{h.judul}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Fakta({ h }: { h: Hotspot }) {
  if (h.fakta.length === 0) return null
  return (
    <table className="fakta">
      <tbody>
        {h.fakta.map((f) => {
          const u = infoUkuran(f.ukuran)
          return (
            <tr key={f.label}>
              <th scope="row">{f.label}</th>
              <td>
                {formatAngka(u.nilai as number)} {u.satuan}
              </td>
              <td>
                <abbr title={ARTI[TINGKAT[u.status]]}>{TINGKAT[u.status]}</abbr>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function PanelTitik({ id }: { id: string }) {
  const h = HOTSPOT.find((v) => v.id === id)
  if (!h) return null
  const sumber = [...new Set(h.fakta.flatMap((f) => infoUkuran(f.ukuran).sumber))]
  return (
    <Lembar judul={h.judul} arab={h.istilah_arab} jenis="titik">
      <p className="ringkas">{h.ringkas}</p>
      {h.isi.split('\n\n').map((p) => (
        <p key={p}>{p}</p>
      ))}
      <Fakta h={h} />
      <p className="akurasi">
        <strong>{h.akurasi.tingkat}</strong>
        <span>
          {ARTI[h.akurasi.tingkat]} {h.akurasi.catatan}
        </span>
      </p>
      {sumber.length > 0 && (
        <p className="sumber">
          Sumber angka:{' '}
          {sumber.map((s, i) => (
            <a key={s} href={s} target="_blank" rel="noreferrer">
              {new URL(s).hostname.replace(/^www\./, '')}
              {i < sumber.length - 1 ? ' ' : ''}
            </a>
          ))}
        </p>
      )}
      {h.status !== 'terbit' && <p className="draf">Draf. Isi ini belum diperiksa peninjau keagamaan.</p>}
    </Lembar>
  )
}
