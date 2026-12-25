# Pedoman adab

Aturan supaya tempat suci ditampilkan dengan hormat dan isi keagamaannya benar. Sumbernya [PRD-06](../prd/0-fondasi/PRD-06-pedoman-adab.md). Aturan ini berlaku untuk dunia 3D, UI, konten, tur, dan materi promosi.

## Aturan keras

| No. | Aturan | Yang memeriksa |
|---|---|---|
| 1 | Tidak menggambarkan Nabi, sahabat, atau malaikat dalam bentuk apa pun | Manusia |
| 2 | Tidak ada skor, lencana, peringkat, atau hadiah untuk ibadah | `pnpm check:adab` mencari katanya, manusia memeriksa maknanya |
| 3 | Tidak ada iklan, logo sponsor, atau harga di dalam area Masjidil Haram dan masyair. Merek biro hanya di bingkai UI | Manusia, lalu PRD-47 |
| 4 | Kamera tidak berdiri atau mendarat di atas Ka'bah. Mode terbang minimal 30 m di atas Mataf | `data/zona-terlarang.json`, ditegakkan PRD-15 |
| 5 | Figur jamaah generik, berpakaian sesuai syariat, tanpa wajah yang bisa dikenali | Manusia, pada PRD-19 |
| 6 | Tidak ada kalimat yang menyiratkan tur menggantikan umrah atau haji | `pnpm check:adab` mencari ungkapannya, manusia memeriksa maknanya |

Aturan tambahan:

- **Khilaf fikih** dijelaskan netral dengan kalimat "ikuti pembimbing Anda". Jangan memilih mazhab.
- **Keamanan lapangan:** posisi CCTV, pos keamanan, dan jalur VIP tidak dipetakan.
- Pemeriksaan otomatis hanya menangkap kata yang dikenalnya. Lulus pemeriksaan **bukan** berarti sudah layak terbit.

## Teks Al-Qur'an, doa, dan hadis

Teks suci tidak pernah diketik ulang dan tidak pernah dihasilkan AI.

1. Berkas asli dari sumber disimpan utuh di `data/acuan/<id sumber>.txt`, satu teks per baris: `kunci|teks`. Untuk ayat, kuncinya `surah|ayat`.
2. Hash berkas itu dicatat di `data/sumber.json`.
3. Teks yang dipakai disalin dari berkas itu ke `data/teks-suci.json` beserta hash-nya.
4. Konten hanya menyebut id-nya di kolom `kutipan`.

`pnpm check:adab` menghitung ulang ketiganya. Satu huruf atau harakat yang berbeda membuat CI gagal, termasuk bila hash-nya ikut diubah. Konten yang memuat lebih dari lima kata Arab langsung di teksnya juga ditolak.

Tampilkan dengan font Arab yang mendukung harakat lengkap. Pemilihan font dan lisensinya ada di PRD-38.

### Sumber teks belum dipilih

`data/teks-suci.json` masih kosong. Kandidat untuk ayat adalah [Tanzil](https://tanzil.net/docs/text_license): lisensi CC BY 3.0, boleh disalin utuh dan dipakai di situs, tidak boleh diubah, wajib menyebut Tanzil Project dan menautkan tanzil.net. Format berkasnya cocok dengan aturan di atas. Pemilik proyek menyetujui lisensinya dan peninjau menyetujui sumbernya sebelum berkasnya masuk. Sumber doa dan hadis juga belum dipilih.

## Alur tinjauan

| Status | Arti | Siapa |
|---|---|---|
| `draf` | Ditulis, belum diperiksa | Siapa pun, termasuk AI |
| `ditinjau` | Isi dibaca dan disetujui | Peninjau manusia |
| `terbit` | Disetujui untuk publik | Peninjau manusia |

Langkah peninjau:

1. Pemilik proyek menambahkan peninjau ke `data/peninjau.json` (`id`, `nama`, `peran`, `bersedia_dicantumkan`). Repo ini publik, jadi minta persetujuan orangnya dulu.
2. Peninjau menjalankan `pnpm tinjau <berkas> <id peninjau>`, membaca isinya, lalu mengetik nama lengkapnya. Tambahkan `terbit` di akhir untuk menerbitkan.

Alat itu menolak dijalankan tanpa terminal, jadi skrip dan agen AI tidak bisa memakainya begitu saja. Persetujuan terikat ke hash isi: mengubah satu kata membatalkannya, dan konten harus kembali ke `draf`. Ini pagar, bukan bukti identitas. Riwayat git tetap menjadi catatan siapa yang mengubah apa.

`pnpm build` menerima draf supaya pekerjaan bisa dilihat. `pnpm build:produksi` menolak draf, dan menolak rilis bila belum ada satu pun peninjau. **Situs publik hanya boleh memakai `build:produksi`.**

## Zona terlarang untuk kamera

Volume di `data/zona-terlarang.json` berupa silinder berpusat di Ka'bah. Angkanya batas pengaman, bukan ukuran bangunan.

| Zona | Jari-jari | Tinggi | Mode |
|---|---|---|---|
| `kaaba-dalam` | 4,8 m | 0 sampai 2,5 m | jalan, terbang |
| `kaaba-atas` | 9 m | 2,5 sampai 30 m | jalan, terbang |
| `mataf-udara` | 150 m | 0 sampai 30 m | terbang |

Lingkaran dipakai karena arah putar Ka'bah dan batas Mataf baru diambil dari OSM di PRD-23 dan PRD-25. Tes memastikan zona Ka'bah mencakup sudut terjauh tapak untuk semua arah putar. Radius 150 m belum bisa dibandingkan dengan batas Mataf yang sebenarnya, jadi PRD-25 wajib memeriksanya.

## Yang masih menunggu manusia

- Minimal satu pembimbing ibadah atau ustaz sebagai peninjau (AC-06.4).
- Persetujuan sumber teks Al-Qur'an, doa, dan hadis.
- Pemeriksaan ejaan Arab dan arti istilah di [glosarium](glosarium.md).
