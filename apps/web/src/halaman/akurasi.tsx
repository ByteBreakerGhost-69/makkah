import hasil from '../../../../docs/qa/akurasi.json' with { type: 'json' }
import { formatAngka } from '../shell/jarak.ts'

const ARTI = [
  ['A', 'Terukur', 'Mengikuti ukuran yang bersumber. Selisihnya paling banyak 1% atau 5 cm.'],
  ['B', 'Data terbuka', 'Mengikuti OpenStreetMap, Overture, atau Copernicus. Bisa meleset beberapa meter.'],
  ['C', 'Rekonstruksi', 'Letak atau bentuknya perkiraan, dan selalu diberi label.'],
] as const

const bulat = new Intl.NumberFormat('id-ID')

const hitung = (t: string) => hasil.landmark.filter((l) => l.tingkat === t).length

/** Angkanya diukur ulang dari berkas dunia yang sudah jadi, lihat scripts/qa-akurasi.ts. */
export function Akurasi() {
  const { kota } = hasil
  const terbesar = Math.max(...hasil.jarak.map((j) => j.selisih_persen))
  return (
    <main className="dokumen">
      <title>Seberapa akurat? | Makkah 1:1</title>
      <h1>Seberapa akurat dunia ini?</h1>
      <p>
        "1:1" berlaku untuk skala dan letak. Satu meter di sini adalah satu meter di Makkah. Itu tidak berarti setiap ukiran
        ditiru, jadi setiap benda diberi satu dari tiga tingkat.
      </p>
      <div className="gulir">
        <table>
          <thead>
            <tr>
              <th scope="col">Tingkat</th>
              <th scope="col">Arti</th>
              <th scope="col">Ukuran landmark</th>
              <th scope="col">Bangunan kota</th>
            </tr>
          </thead>
          <tbody>
            {ARTI.map(([t, nama, arti]) => (
              <tr key={t}>
                <th scope="row">{t}</th>
                <td>
                  {nama}. <span className="lirih">{arti}</span>
                </td>
                <td>{hitung(t)}</td>
                <td>{bulat.format(t === 'A' ? 0 : t === 'B' ? kota.tingkat_B : kota.tingkat_C)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Hampir semua bangunan kota bertingkat C. Tapaknya dari data peta, tetapi hanya {bulat.format(kota.tingkat_B)} dari{' '}
        {bulat.format(kota.bangunan)} yang tingginya tercatat. Sisanya kami taksir dari luas tapak dan data ketinggian.{' '}
        {bulat.format(kota.dibuang_karena_sudah_rata)} tapak dibuang karena citra satelit 2026 menunjukkan lahannya sudah rata.
      </p>

      <h2>Landmark, diukur ulang dari model jadi</h2>
      <div className="gulir">
        <table>
          <thead>
            <tr>
              <th scope="col">Ukuran</th>
              <th scope="col">Sumber</th>
              <th scope="col">Di dunia ini</th>
              <th scope="col">Tingkat</th>
            </tr>
          </thead>
          <tbody>
            {hasil.landmark.map((l) => (
              <tr key={l.id}>
                <th scope="row">{l.nama}</th>
                <td>{formatAngka(l.registri)} m</td>
                <td>{formatAngka(l.terukur)} m</td>
                <td>{l.tingkat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Jarak antar tempat</h2>
      <p>
        Dibandingkan jarak geodesik di permukaan bumi (WGS84). Selisih terbesarnya {formatAngka(terbesar * 1000)} per seratus
        ribu bagian, atau beberapa sentimeter dalam 17 km.
      </p>
      <div className="gulir">
        <table>
          <thead>
            <tr>
              <th scope="col">Dari</th>
              <th scope="col">Ke</th>
              <th scope="col">Geodesik</th>
              <th scope="col">Di dunia ini</th>
            </tr>
          </thead>
          <tbody>
            {hasil.jarak.map((j) => (
              <tr key={j.dari + j.ke}>
                <th scope="row">{j.dari}</th>
                <td>{j.ke}</td>
                <td>{bulat.format(j.geodesik_m)} m</td>
                <td>{bulat.format(j.dunia_m)} m</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Yang belum kami ketahui</h2>
      <p>
        Tinggi tanah di bawah gedung adalah perkiraan, karena satelit merekam atapnya. Yang paling lemah adalah lereng Abu
        Qubais di timur masjid. Bagian dalam masjid hanya dibuat sedalam 22 m dari Mataf, dan susunan kolomnya rekonstruksi.
        Kaligrafi tidak ditampilkan sampai teksnya diperiksa peninjau.
      </p>
      <p>
        <a href="/">Kembali ke dunia 3D</a>
      </p>
    </main>
  )
}
