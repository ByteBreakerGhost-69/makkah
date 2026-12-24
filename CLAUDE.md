# Aturan proyek Makkah 1:1

Dunia 3D Makkah skala 1:1 di browser. Tujuan: tur dan edukasi, produk untuk biro travel umrah, dan portofolio.

## Cara kerja

- Satu sesi mengerjakan satu PRD. Baca PRD itu, `docs/keputusan/`, dan berkas yang disebutnya saja.
- Urutan ada di `URUTAN.md`, kemajuan di `STATUS.md`. Jangan mulai PRD yang ketergantungannya belum `selesai`.
- Kerjakan sampai kriteria selesai terbukti. Bukti berarti keluaran perintah, angka, atau tangkapan layar yang sudah dibuka dan dilihat.
- Bila kriteria tidak tercapai, tulis angkanya apa adanya dan tandai `terblokir`. Jangan melonggarkan kriteria atau menghapus tes.
- Keputusan yang mengubah PRD lain ditulis di `docs/keputusan/NNNN-judul.md` dan PRD terkait diperbarui.
- Tanyakan ke pemilik proyek hanya untuk biaya, akun, lisensi, dan hal yang tidak bisa dibatalkan. Selebihnya pilih yang wajar dan catat.
- Laporan akhir singkat: apa yang jadi, bukti, dan apa yang tersisa.

## Aturan teknis

- 1 unit = 1 meter. x = timur, y = atas, z = selatan. Titik asal di pusat Ka'bah, y = 0 di lantai Mataf.
- Konversi koordinat hanya lewat `packages/geo` atau `pipeline/geo/crs.py`. Jangan memakai UTM atau Web Mercator untuk geometri.
- Dimensi landmark hanya dari `data/ukuran.json`. Tidak ada angka ajaib di skrip model.
- `packages/engine` tidak mengimpor React. UI tidak menyentuh objek three. Keduanya bertemu di `EngineBridge`.
- Setiap sumber daya GPU yang dibuat harus punya jalan `dispose`.
- Batas performa ada di `data/anggaran-performa.json`. Ukur sebelum dan sesudah mengubah jalur render.
- Kunci versi dependensi. Periksa API pustaka di `node_modules` sebelum memakainya, karena three.js sering berubah antar rilis.

## Aturan data

- Jangan memakai Google 3D Tiles, Google Earth, atau Street View sebagai bahan model atau ukuran.
- Setiap aset terdaftar di `data/sumber.json` dengan lisensi. Tanpa lisensi, tidak masuk.
- Jangan mengarang ukuran, koordinat, nomor gerbang, atau sumber. Tulis `perlu_verifikasi`.

## Aturan adab

- Tidak ada penggambaran Nabi, sahabat, atau malaikat.
- Tidak ada skor, lencana, atau hadiah untuk ibadah. Tidak ada iklan atau logo di dalam area suci.
- Ayat, hadis, dan doa tidak pernah diketik dari ingatan. Ambil dari sumber terverifikasi beserta hash-nya.
- Jangan membuat kaligrafi Arab karangan. Pakai motif tanpa huruf bila teks terverifikasi belum ada.
- Tur tidak pernah disebut pengganti umrah atau haji.
- Hanya manusia yang boleh mengubah status konten menjadi `ditinjau`.

## Perintah

```bash
pnpm check          # lint, typecheck, tes cepat
pnpm test:e2e       # Playwright
pnpm data build X   # bangun ulang bagian pipeline
pnpm visual         # regresi visual, buka PNG-nya
pnpm perf           # profil performa
pnpm qa:akurasi     # bukti skala 1:1
pnpm gate           # semua pemeriksaan rilis
```

Perintah di atas dibuat bertahap oleh PRD-01, 04, 12, 21, dan 55.
