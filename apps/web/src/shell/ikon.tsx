import type { SVGProps } from 'react'

/** Satu ketebalan garis dan satu kisi 24 untuk semua ikon. */
function Ikon({ children, ...sisa }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden="true" {...sisa}>
      {children}
    </svg>
  )
}

export const IkonTempat = () => (
  <Ikon>
    <path d="M4 6h16M4 12h16M4 18h10" />
  </Ikon>
)
export const IkonTutup = () => (
  <Ikon>
    <path d="m6 6 12 12M18 6 6 18" />
  </Ikon>
)
export const IkonSetelan = () => (
  <Ikon>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Ikon>
)
export const IkonJalan = () => (
  <Ikon>
    <circle cx="13" cy="4.5" r="1.6" />
    <path d="m9 21 2.5-6L9 12l1.5-4.5 3 1 1.5 2.5 2.5 1M12 14l3 2.5L16 21M10.500 7.500 7 9.500V12.500" />
  </Ikon>
)
export const IkonTerbang = () => (
  <Ikon>
    <path d="M3 19h18M12 14V3M8 7l4-4 4 4" />
  </Ikon>
)
export const IkonCari = () => (
  <Ikon>
    <circle cx="10.500" cy="10.500" r="6" />
    <path d="m15 15 5 5" />
  </Ikon>
)
/** Penunjuk arah Ka'bah: panah di atas denah kotak. */
export const IkonArah = () => (
  <Ikon>
    <path d="M12 21V5M6 11l6-7 6 7" />
  </Ikon>
)
export const IkonKembali = () => (
  <Ikon>
    <path d="M6 9h12v10H6zM6 12.500h12M10 5l2-2 2 2" />
  </Ikon>
)
