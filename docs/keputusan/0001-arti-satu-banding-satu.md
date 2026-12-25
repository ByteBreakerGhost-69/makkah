# 0001: Arti "1:1" dan cara memberi tingkat akurasi

| | |
|---|---|
| Status | diterima |
| Tanggal | 2026-12-24 |
| Asal | [PRD-00](../../prd/0-fondasi/PRD-00-piagam-produk.md) |
| Berdampak ke | PRD-05, PRD-08, PRD-12, PRD-41 |

## Masalah

"1:1" mudah dibaca sebagai "persis sampai sentimeter". Itu tidak bisa dipenuhi: interior masjid dan fasad kebanyakan gedung tidak punya data ukuran terbuka. Definisi tiga tingkat di PRD-00 juga belum menjawab tiga hal:

1. Satu objek bisa mencampur sumber. Tinggi menara jam bersumber tertulis, sedangkan tapaknya dari peta terbuka.
2. `data/ukuran.json` punya status `konflik` dan `perlu_verifikasi`, yang belum dipetakan ke A, B, atau C.
3. Gedung kota bisa punya tapak dari data, tetapi tingginya taksiran.

## Keputusan

**"1:1" berarti skala dan posisi.** Satu unit sama dengan satu meter, dan setiap objek berada di koordinat aslinya. Detail bentuk mengikuti tingkat akurasinya.

**Tingkat dicatat per ukuran, lalu diringkas per objek.** Label objek mengambil tingkat terendah di antara tapak dan tinggi utamanya. Bagian lain yang tingkatnya lebih rendah disebut di panel info, misalnya "Tinggi terukur, tapak dari data peta terbuka, fasad rekonstruksi".

| Asal ukuran | Tingkat | Yang boleh tampil |
|---|---|---|
| `ukuran.json`, status `bersumber` | A | Angka dan sumber |
| `ukuran.json`, status `konflik` | A | Nilai kerja, nilai lain, dan sumber keduanya |
| `ukuran.json`, status `data_terbuka` | B | Angka dengan kata "sekitar", nama data, dan nilai lain bila ada |
| Tapak OSM/Overture, elevasi Copernicus DEM | B | Angka dengan kata "sekitar" dan nama data |
| Tinggi gedung dari `height` atau jumlah lantai | B | Sama seperti di atas |
| Tinggi gedung hasil taksiran | C | Tanpa angka |
| `ukuran.json`, status `perlu_verifikasi` | C | Tanpa angka |
| Tidak ada sumber | C | Tanpa angka |

`perlu_verifikasi` naik ke B bila nilainya kemudian diambil dari OSM, dan ke A bila sumber tertulis ditemukan.

## Contoh

| Objek | Tapak | Tinggi | Label objek |
|---|---|---|---|
| Ka'bah | A | A, konflik 13,1 m lawan sekitar 15 m | A |
| Menara jam | B | A, 601 m | B |
| Gedung kota dengan tinggi taksiran | B | C | C |

## Akibat

- Banyak gedung kota akan berlabel C walaupun tapaknya nyata. Itu memang tujuannya: halaman `/akurasi` melaporkan jumlah A, B, dan C apa adanya.
- Panel info perlu menampung rincian per ukuran, bukan hanya satu huruf.
- Klaim pemasaran memakai "skala dan posisi 1:1". Kata seperti "replika persis" tidak dipakai.

## Pilihan yang ditolak

- **Satu tingkat untuk seluruh objek tanpa rincian.** Menara jam akan tampak terukur seluruhnya, padahal tapaknya tidak.
- **Menurunkan status `konflik` menjadi C.** Sumbernya ada; yang jujur adalah menampilkan perbedaannya.
- **Hanya membangun yang terukur.** Kota akan nyaris kosong dan tidak berguna untuk mengenal lokasi.
