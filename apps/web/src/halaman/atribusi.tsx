import { sumberDipakai } from '@makkah/shared'

/** Seluruh isinya berasal dari data/sumber.json. */
export function Atribusi() {
  return (
    <main className="dokumen">
      <title>Sumber data dan lisensi | Makkah 1:1</title>
      <h1>Sumber data dan lisensi</h1>
      <p>
        Dunia ini dibuat dari data terbuka berikut. Data tersebut sudah kami olah. Proyek ini tidak berafiliasi dengan
        dan tidak didukung resmi oleh penyedia data mana pun.
      </p>
      {sumberDipakai.map((s) => (
        <section key={s.id}>
          <h2>
            <a href={s.url}>{s.nama}</a>
          </h2>
          {s.atribusi.map((kalimat) => (
            <p key={kalimat} lang="en">
              {kalimat}
            </p>
          ))}
          <p>
            Lisensi:{' '}
            <a href={s.lisensi_url} lang="en">
              {s.lisensi}
            </a>
          </p>
        </section>
      ))}
      <section>
        <h2>Huruf</h2>
        <p>
          <a href="https://www.brailleinstitute.org/freefont/">Atkinson Hyperlegible Next</a> dari Braille Institute dan{' '}
          <a href="https://software.sil.org/scheherazade/">Scheherazade New</a> dari SIL Global. Keduanya berlisensi{' '}
          <a href="https://openfontlicense.org/open-font-license-official-text/" lang="en">
            SIL Open Font License 1.1
          </a>
          .
        </p>
      </section>
      <p>
        <a href="/">Kembali ke dunia 3D</a>
      </p>
    </main>
  )
}
