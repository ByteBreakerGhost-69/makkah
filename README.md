# Makkah 1:1

Paket 57 PRD untuk membangun Makkah skala 1:1 di browser: Masjidil Haram, kawasan sekitarnya, Mina, Muzdalifah, Arafah, dan seluruh kota. Ditulis untuk dieksekusi Claude Code, satu PRD per sesi.

## Mulai

1. Ekstrak folder ini, buka terminal di dalamnya, lalu jalankan `git init` dan `claude`.
2. Atur effort ke high: `/effort high`.
3. Ketik `/kerjakan-prd 00`, lalu lanjutkan sesuai [URUTAN.md](URUTAN.md).
4. Setelah satu PRD selesai, commit, lalu `/clear` sebelum PRD berikutnya.

Data peta diunduh saat PRD-07 dan PRD-08, jadi jalankan Claude Code di komputer Anda sendiri dengan internet terbuka.

## Menjalankan

Butuh Node 24, `pnpm` (sekali saja: `corepack enable`), dan `uv` untuk pipeline Python.

```bash
pnpm install
pnpm dev        # buka http://localhost:5173
pnpm check      # lint, typecheck, dan tes cepat
pnpm test:e2e   # butuh `pnpm exec playwright install chromium`
```

Terrain dibangun ulang dengan `pnpm data build terrain`, sekitar 2 menit. Unduhan pertama sekitar 105 MB. Hasilnya di `pipeline/out/`, dan perbandingannya di `docs/qa/terrain.html`.

Di Windows, atur `PW_CHANNEL=msedge` supaya tes e2e memakai Edge tanpa unduhan browser.

## Isi paket

| Berkas | Fungsi |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Aturan proyek yang dibaca Claude Code di setiap sesi |
| [URUTAN.md](URUTAN.md) | Urutan kerja, gelombang paralel, dan peta ketergantungan |
| [INDEKS.md](INDEKS.md) | Daftar semua PRD per fase |
| [STATUS.md](STATUS.md) | Papan kemajuan |
| `prd/` | 57 PRD dalam 8 fase |
| `data/ukuran.json` | Dimensi landmark beserta sumber dan konflik antar sumber |
| `data/titik-elevasi.geojson`, `data/masker-haram.geojson` | Tinggi pelataran Haram, semuanya perkiraan tingkat C |
| `data/kaaba-tapak.json` | Koordinat empat sudut Ka'bah, bukan persegi |
| `data/sumber.json` | Sumber data dan lisensi, termasuk yang dilarang |
| `data/vektor-uji-crs.json`, `data/uji-matahari.json` | Nilai acuan untuk tes otomatis |
| `data/anggaran-performa.json` | Batas FPS, memori, dan unduhan |
| `.claude/skills/kerjakan-prd/` | Perintah `/kerjakan-prd` |

## Jalur MVP dulu

26 PRD membentuk versi pertama yang sudah layak dipamerkan: berdiri di Mataf, Ka'bah detail, riwaq, menara jam, serta terrain dan massa gedung seluruh kota di latar. Selesaikan ini sebelum yang lain. Bagian bisnis travel baru berguna setelah ada sesuatu yang membuat biro kagum.

## Kapan memakai ultracode

11 PRD ditandai `ultracode` karena pekerjaannya terbagi rapi untuk banyak subagen: riset sumber, enam kawasan, delapan situs, atau audit. Sisanya cukup effort high.

- Tulis kata `ultracode` di prompt untuk tugas itu saja. Mengaktifkannya untuk seluruh sesi membuat Claude mempertimbangkan banyak subagen di setiap tugas.
- Ultracode memakai kuota jauh lebih banyak. Di paket Pro, kerjakan satu PRD ultracode per jendela limit, dan aktifkan workflow lewat `/config` bila belum menyala.
- Bila limit habis di tengah jalan, [STATUS.md](STATUS.md) dan commit terakhir cukup untuk melanjutkan.

## Yang perlu diketahui sejak awal

- **1:1 berlaku untuk skala dan posisi.** Detail interior masjid dan fasad kebanyakan gedung tidak punya data ukuran terbuka, jadi dibuat sebagai rekonstruksi dan diberi label. Lihat tingkat akurasi A, B, C di PRD-00.
- **Beberapa ukuran masih bertentangan antar sumber**, termasuk tinggi Ka'bah dan panjang Mas'a. PRD-05 menyelesaikannya.
- **Google 3D Tiles tidak dipakai.** Kebijakannya melarang mengekstrak ukuran atau menyimpan datanya.
- **Tiga hal butuh manusia:** peninjau keagamaan, uji di HP asli, dan pengecekan hukum untuk lisensi data serta privasi sebelum kontrak berbayar.
- Angka FPS, ukuran unduhan, dan metrik produk adalah **target rancangan**, belum hasil uji.
