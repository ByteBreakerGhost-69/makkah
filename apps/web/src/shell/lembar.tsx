import { type ReactNode, useEffect, useId, useRef } from 'react'
import { bukaPanel } from '../dunia/keadaan.ts'
import { IkonTutup } from './ikon.tsx'

/** Lembar di sisi bawah HP, dan di sisi kiri layar lebar. Dunia tetap terlihat dan tetap bisa digeser. */
export function Lembar({ judul, arab, jenis, children }: { judul: string; arab?: string; jenis: string; children: ReactNode }) {
  const id = useId()
  const badan = useRef<HTMLElement>(null)

  useEffect(() => {
    const sebelum = document.activeElement
    badan.current?.focus({ preventScroll: true })
    const tutup = (e: KeyboardEvent) => {
      if (e.key === 'Escape') bukaPanel(null)
    }
    window.addEventListener('keydown', tutup)
    return () => {
      window.removeEventListener('keydown', tutup)
      if (sebelum instanceof HTMLElement && sebelum.isConnected) sebelum.focus({ preventScroll: true })
    }
  }, [])

  return (
    <section ref={badan} className={`lembar lembar-${jenis}`} data-ui role="dialog" aria-labelledby={id} tabIndex={-1}>
      <header>
        <h2 id={id}>
          {judul}
          {arab && (
            <span lang="ar" dir="rtl">
              {arab}
            </span>
          )}
        </h2>
        <button type="button" className="tutup" onClick={() => bukaPanel(null)} aria-label={`Tutup ${judul}`}>
          <IkonTutup />
        </button>
      </header>
      <div className="lembar-isi">{children}</div>
    </section>
  )
}
