# 0006: Tinggi tanah dari GLO-30, dan batas kepercayaannya

| | |
|---|---|
| Status | diterima |
| Tanggal | 2026-12-25 |
| Asal | [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md) |
| Berdampak ke | PRD-08, PRD-09, PRD-11, PRD-13, PRD-25, PRD-26, PRD-30, PRD-32, PRD-36 |

## Masalah

GLO-30 merekam atap dan tebing, bukan tanah. Masker 45 m di sekitar 181.613 tapak menutup 27% wilayah. Mengisi masker dari tepinya saja, seperti tertulis di PRD, gagal di kota sepadat ini: bukit berpenghuni terpotong lebih dari 20 m dan lembah terangkat menjadi jembatan antar bukit.

## Keputusan

1. Interpolasinya tetap thin plate spline, ditambah **pegangan lunak**: sel yang tidak menonjol lebih dari 0,5 m dari sekitarnya, biasanya jalan dan lahan kosong.
2. Hasilnya **dijepit**: tidak lebih tinggi dari DEM, dan tidak lebih rendah dari DEM dikurangi 3 m, atau sampai 15 m di sel yang tertutup gedung. Di sekitar gedung 25 m ke atas batas bawahnya sel terendah di sekitarnya.
3. **Kawasan Haram** hanya memakai titik kontrol di `data/titik-elevasi.geojson`. Mataf dibuat tepat datar di y = 0 sampai 90 m dari pusat Ka'bah.
4. **Kompleks istana di Abu Qubais** diinterpolasi dari tanah di sekelilingnya, karena menutup seluruh punggung bukit.
5. Mesh memakai RTIN dengan galat yang dihitung sekali untuk seluruh kota. Petak setingkat selalu bertemu tepat, dan rok hanya diperlukan di batas antar tingkat.

## Lantai Mataf: 291,8 m

Tidak ditemukan survei atau dokumen yang menyebut tinggi lantai Mataf. Angka 277 m yang sering dikutip adalah tinggi kota Makkah. Nilai 291,8 m (EGM2008) adalah persentil 25 dari 20 sel GLO-30 berjarak 15 sampai 75 m dari pusat Ka'bah. Sel-sel itu berkisar 290 sampai 307 m, karena masjid di sekelilingnya ikut terekam.

Angka ini hanya menggeser seluruh dunia naik atau turun. Yang bisa terlihat salah adalah beda tinggi antara Mataf dan pelataran, dan itu tingkat C.

## Hasil

| Pemeriksaan | Hasil | Batas |
|---|---|---|
| RMSE di luar masker | 0 m | 0,5 m |
| Tonjolan terbesar di 35 tapak gedung dalam 400 m, sebelum | 22,4 m | |
| Tonjolan yang sama, sesudah | 2,5 m | 3 m |
| Piksel celah di 20 sudut kamera, WebGPU | 0 | 0 |
| Piksel celah yang sama dengan rok dimatikan | 1.700 | pembanding |
| Build ulang | hash 305 petak identik | |

Tonjolan diukur pada tapak 400 m2 ke atas: persentil 90 tinggi di dalam tapak terhadap tanah terbuka 10 sampai 70 m di sekelilingnya.

## Yang tidak bisa dibuktikan

- **Tidak ada pembanding tanah telanjang.** Di dalam masker, angka di atas membuktikan gedung sudah hilang, bukan bahwa tingginya benar. Perkiraan galatnya beberapa meter, dan lebih besar di bukit yang padat bangunan.
- **Abu Qubais** paling lemah. DEM mencatat 345 sampai 369 m di kompleks istana, sedangkan terrain ini 300 sampai 340 m. Berapa bagian bukit dan berapa bagian gedung tidak diketahui.
- **Data radarnya dari 2011 sampai 2015.** Penggalian dan perataan sesudah itu tidak terekam.
- Puncak tajam lebih rendah dari angka umum karena sel 30 m merata-ratakannya. Jabal Nur di sini 584 m.
- Noise batuan di lereng adalah hiasan, bukan data. Tingginya paling banyak 1,5 m, dan nol di jalan dan gedung.

## Untuk PRD berikutnya

- **Lisensi:** tapak Overture dan jalan ikut menentukan bentuk terrain, jadi `tileset.json` ditandai ODbL-1.0 sebagai langkah aman. PRD-11 semula menganggap hanya `kota` yang ODbL. Ahli hukum perlu memutuskan apakah ini turunan ODbL dan apakah cocok dengan lisensi Copernicus.
- **PRD-08:** hanya 166 dari 181.613 bangunan yang punya tinggi atau jumlah lantai, jadi hampir semua tinggi gedung akan berupa taksiran.
- **PRD-11:** petak tingkat 3 berisi sampai 67.419 segitiga, di atas batas 60.000. Bagi petak itu atau longgarkan galat pinggiran.
- **PRD-25 dan PRD-26:** terrain berada tepat di y = 0 di bawah Mataf. Turunkan atau lubangi di bawah lantai supaya tidak berkedip.
