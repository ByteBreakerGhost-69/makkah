# Piagam produk Makkah 1:1

Dokumen ini menetapkan apa yang dibangun, untuk siapa, dan apa arti "1:1". PRD lain merujuk ke sini. Sumbernya [PRD-00](../prd/0-fondasi/PRD-00-piagam-produk.md); istilahnya ada di [glosarium](glosarium.md).

## Produk

Makkah skala 1:1 yang dibuka di browser tanpa instalasi. Satu unit di dunia 3D sama dengan satu meter di lapangan.

## Pengguna

| Pengguna | Kebutuhan |
|---|---|
| Orang umum | Tur dan belajar tentang Makkah |
| Biro travel umrah | Alat jual dan pembekalan jamaah |
| Calon klien atau perekrut | Menilai karya ini sebagai portofolio |

## Cakupan wilayah

Lintang 21,30-21,52 dan bujur 39,70-40,02, sekitar 33 x 24 km. Di dalamnya ada kota Makkah, Mina, Muzdalifah, dan Arafah.

## Arti "1:1"

"1:1" berarti skala dan posisi, bukan detail sentimeter di semua tempat. Karena itu setiap objek membawa satu dari tiga tingkat akurasi. Alasan dan aturan rincinya ada di [keputusan 0001](keputusan/0001-arti-satu-banding-satu.md).

### Tingkat A: terukur

- **Definisi:** dimensi punya sumber tertulis di `data/ukuran.json`.
- **Contoh:** sisi Ka'bah, tinggi menara jam.
- **Aturan tampilan:** label "Terukur". Angka boleh ditampilkan, selalu bersama tautan sumbernya. Bila sumber bertentangan, tampilkan juga nilai lainnya.

### Tingkat B: turunan data terbuka

- **Definisi:** tapak berasal dari OSM atau Overture, dan elevasi dari Copernicus DEM.
- **Contoh:** mayoritas gedung kota.
- **Aturan tampilan:** label "Dari data peta terbuka". Angka ditulis dengan kata "sekitar" dan menyebut nama datanya.

### Tingkat C: rekonstruksi wajar

- **Definisi:** bentuk masuk akal tanpa sumber ukuran.
- **Contoh:** fasad gedung biasa, interior yang tidak terdokumentasi.
- **Aturan tampilan:** label "Rekonstruksi". Angka ukuran tidak ditampilkan, dan objek tidak pernah disajikan seolah-olah terukur.

Tingkat akurasi tersimpan sebagai metadata objek dan terlihat di panel info. Label selalu berupa teks, tidak cukup dengan warna saja.

## Pembeda

Aplikasi yang sudah ada antara lain vMakkah, VHAJJ dari kementerian Saudi, dan Salik Al-Mashaer. Produk ini berbeda karena:

- langsung terbuka di browser;
- menyajikan seluruh kota dalam satu dunia menerus;
- bisa diberi merek biro travel.

## Metrik keberhasilan v1

Semua angka ini target rancangan, belum hasil uji.

| Metrik | Target |
|---|---|
| Pengunjung yang mencapai tampilan Ka'bah interaktif | 60% |
| Median waktu ke adegan pertama pada 4G | di bawah 6 detik |
| Biro travel yang mencoba demo | minimal 3 |
| Temuan adab tingkat berat yang terbuka saat rilis | 0 |

## Di luar lingkup

- Simulasi manasik bernilai (skor, lulus atau tidak). Tur boleh menjelaskan urutan umrah, tetapi tidak menguji ibadah.
- Multiplayer umum, VR headset, dan aplikasi native. Boleh menjadi v2.
- Klaim afiliasi resmi dengan otoritas Saudi mana pun.
