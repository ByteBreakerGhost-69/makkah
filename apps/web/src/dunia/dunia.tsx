import type { TingkatKualitas } from '@makkah/engine'
import { useEffect, useRef } from 'react'
import { baca, simpan } from './ingatan.ts'
import { pasangEngine, useDunia } from './keadaan.ts'
import { titikMuncul } from './muncul.ts'

const MENEPI_MS = 4000

/** Kanvas dan sambungannya ke store. Tidak pernah dirender ulang selama dunia hidup. */
export function Dunia() {
  const wadah = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const batal = new AbortController()
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)')
    let buang = () => {}
    const lama = setTimeout(() => useDunia.setState((s) => (s.tahap === 'memuat' ? { lama: true } : {})), 10_000)

    async function mulai() {
      const [{ buatEngine, dariUrl, memandang }, { worldPosition }] = await Promise.all([
        import('@makkah/engine'),
        import('@makkah/geo'),
      ])
      const el = wadah.current
      if (batal.signal.aborted || !el) return
      const q = new URLSearchParams(location.search)
      const harness = q.has('harness')
      const ingatan = baca()
      const { mata, pandang } = titikMuncul(el.clientWidth, el.clientHeight)
      const awal = memandang(worldPosition(mata[0], mata[1], mata[2]), worldPosition(pandang[0], pandang[1], pandang[2]), 'jalan')
      const pose = dariUrl(location.hash) ?? (ingatan.pose ? dariUrl(ingatan.pose) : undefined) ?? awal
      const tingkat = (q.get('kualitas') ?? ingatan.kualitas) as TingkatKualitas | null
      const waktu = q.has('waktu') ? Date.parse(q.get('waktu')!) : Date.now()
      const e = await buatEngine(el, {
        dunia: `${import.meta.env.BASE_URL}dunia/`,
        pose,
        waktu,
        harness,
        kurangiGerak: kurangiGerak.matches || ingatan.kurangiGerak === true,
        paksaWebGL: q.has('webgl'),
        ...(tingkat ? { tingkat } : {}),
      })
      if (batal.signal.aborted) return e.dispose()
      buang = () => e.dispose()
      pasangEngine(e)
      if (harness) Object.assign(window, { engine: e, dunia: useDunia })
      useDunia.setState({ waktu, waktuHidup: !harness && !q.has('waktu'), ...(tingkat ? { kualitas: tingkat, kualitasOtomatis: false } : {}) })
      if (!harness && !q.has('waktu')) e.perintah({ jenis: 'waktu', waktu, hidup: true })

      e.pada((event) => {
        switch (event.jenis) {
          case 'kemajuan':
            useDunia.setState({ byte: event.byte })
            break
          case 'siap':
            useDunia.setState({ tahap: 'siap' })
            break
          case 'kamera':
            useDunia.setState({ kamera: event.keadaan })
            break
          case 'waktu':
            useDunia.setState({ waktu: event.waktu })
            break
          case 'kualitas':
            useDunia.setState({ kualitas: event.tingkat, kualitasOtomatis: event.otomatis })
            break
          case 'jaringan':
            useDunia.setState({ putus: event.putus })
            break
          case 'gagal':
            useDunia.setState({ tahap: 'gagal' })
            break
        }
      })
      kurangiGerak.addEventListener('change', () => e.perintah({ jenis: 'kurangiGerak', nilai: kurangiGerak.matches }), batal)
      // Posisi terakhir diingat, dan alamat halaman selalu bisa dibagikan.
      const catat = () => {
        const url = useDunia.getState().kamera?.url
        if (!url || harness) return
        simpan({ pose: url })
        history.replaceState(null, '', `#${url}`)
      }
      const berkala = setInterval(catat, 2000)
      batal.signal.addEventListener('abort', () => clearInterval(berkala))
      document.addEventListener('visibilitychange', () => {
        e.perintah({ jenis: document.hidden ? 'jeda' : 'lanjut' })
        if (document.hidden) catat()
      }, batal)
      window.addEventListener('hashchange', () => {
        const p = dariUrl(location.hash)
        if (p) e.perintah({ jenis: 'pindah', pose: p })
      }, batal)
    }

    mulai().catch((galat: unknown) => {
      console.error(galat)
      if (!batal.signal.aborted) useDunia.setState({ tahap: 'gagal' })
    })

    let diam: ReturnType<typeof setTimeout>
    const sadar = () => {
      if (useDunia.getState().menepi) useDunia.setState({ menepi: false })
      clearTimeout(diam)
      diam = setTimeout(() => {
        const fokusDiUi = document.activeElement?.closest('[data-ui]')
        if (!useDunia.getState().panel && !fokusDiUi) useDunia.setState({ menepi: true })
      }, MENEPI_MS)
    }
    for (const n of ['pointerdown', 'pointermove', 'keydown', 'focusin'] as const) window.addEventListener(n, sadar, batal)
    sadar()

    return () => {
      batal.abort()
      clearTimeout(lama)
      clearTimeout(diam)
      pasangEngine(undefined)
      buang()
    }
  }, [])

  return <div ref={wadah} className="kanvas" aria-hidden="true" />
}
