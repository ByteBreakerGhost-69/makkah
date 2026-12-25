const bulat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const satuDesimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export const formatJarak = (m: number) =>
  m < 1000 ? `${bulat.format(m < 100 ? m : Math.round(m / 5) * 5)} m` : `${satuDesimal.format(m / 1000)} km`

export const formatAngka = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n)
