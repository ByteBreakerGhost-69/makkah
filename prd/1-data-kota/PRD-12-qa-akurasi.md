# PRD-12: QA akurasi geospasial

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Bukti terukur bahwa klaim "1:1" benar, dan alarm saat ada perubahan yang merusaknya.

## Spesifikasi

- `scripts/qa-akurasi.ts` membaca tileset jadi (bukan data antara) dan mengukur ulang:
  - dimensi landmark lawan `data/ukuran.json`
  - jarak antar titik acuan lawan jarak geodesik WGS84
  - posisi sudut 100 gedung sampel lawan tapak sumber
- Titik acuan awal: pusat Ka'bah, Jamarat, Masjid Namirah, puncak Jabal ar-Rahmah, puncak Jabal Nur, menara jam.
- Toleransi: A = yang lebih besar dari 1% atau 5 cm; B = 1,5 m horizontal terhadap data sumber; C = tidak diuji, tetapi wajib berlabel C.
- Toleransi berlaku per ukuran, sedangkan jumlah objek A, B, dan C memakai label ringkasan objek ([keputusan 0001](../../docs/keputusan/0001-arti-satu-banding-satu.md)).
- Hasil ditulis ke `docs/qa/akurasi.json` dan dirender sebagai halaman publik `/akurasi`. Halaman ini sekaligus bahan portofolio yang kuat.

## Keluaran

- `scripts/qa-akurasi.ts`, `data/titik-acuan.geojson`, `apps/web/src/pages/akurasi.tsx`

## Kriteria selesai

- [ ] **AC-12.1** 100% objek tingkat A yang sudah ada lulus toleransi. Pemeriksaan berjalan lagi setiap kali landmark baru masuk.
- [ ] **AC-12.2** Semua jarak antar titik acuan meleset di bawah 0,1%.
- [ ] **AC-12.3** Kotak uji seukuran Ka'bah yang diskalakan 3% membuat CI gagal.
- [ ] **AC-12.4** Halaman `/akurasi` menampilkan jumlah objek A, B, dan C apa adanya.

## Verifikasi

```bash
pnpm qa:akurasi
```
