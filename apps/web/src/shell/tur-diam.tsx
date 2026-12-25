import { TEMPAT } from '@makkah/content'

const ADA = ['mataf', 'hajar-aswad', 'maqam-ibrahim', 'hijr-ismail', 'riwaq', 'atap-masjid', 'gerbang-abdulaziz', 'menara-jam']

/** Pengganti untuk perangkat tanpa WebGPU maupun WebGL 2: delapan gambar dari dunia yang sama. */
export function TurDiam() {
  return (
    <main className="tur-diam">
      <h1>Makkah 1:1</h1>
      <p>
        Browser ini belum bisa menampilkan dunia 3D, jadi kami siapkan delapan pandangan dari dunia yang sama. Untuk versi 3D,
        perbarui browser atau nyalakan akselerasi grafis di setelannya.
      </p>
      {ADA.map((id) => {
        const t = TEMPAT.find((v) => v.id === id)!
        return (
          <figure key={id}>
            <img src={`/tur/${id}.webp`} alt={`${t.nama}. ${t.keterangan}`} loading="lazy" width={1280} height={720} />
            <figcaption>
              <strong>{t.nama}</strong> {t.keterangan}
            </figcaption>
          </figure>
        )
      })}
    </main>
  )
}
