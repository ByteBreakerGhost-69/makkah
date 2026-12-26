# Konflik ukuran dan alasannya

Penjelasan untuk setiap ukuran di `data/ukuran.json` yang sumbernya bertentangan. Dikumpulkan 25 Desember 2026. Halaman yang menentukan pilihan sudah dibaca langsung. Sumber bawaan paket yang hanya muncul sebagai pembanding (Wikiwand, IIS, Smarthistory, dan arsip Wikipedia 2016) tidak dibaca ulang.

Dasar memilih: rincian terbaru dari otoritas Saudi, lalu kecocokan dengan geometri OpenStreetMap, lalu banyaknya sumber. OSM layak menjadi pembanding karena tiga dari empat sisi Ka'bah di sana cocok dengan pengukuran Pusat Riset Haji Universitas Umm al-Qura sampai 4 cm. Kecocokan itu belum tentu bukti terpisah, karena pemeta OSM bisa saja memakai angka yang sama.

Angka yang diukur dari OSM berstatus `data_terbuka` dan bertingkat B, sesuai [keputusan 0001](keputusan/0001-arti-satu-banding-satu.md).

## Ka'bah

**Tinggi, `kaaba.tinggi`: 13,1 m.** Al Jazeera (2026) dan kotak data Wikipedia menulis 13,1 m. Angka 15 m muncul di Al Jazeera Arab, IIS, Smarthistory, dan tag OSM, dan tampaknya berasal dari Ibrahim Rifat (1901). Penulis kitab sejarah Ka'bah yang dikutip satu blog menduga Rifat menaksirnya, bukan mengukurnya. Satu hal belum terjelaskan: Kiswah dicatat setinggi 14 m, lebih tinggi dari dinding 13,1 m. **Keyakinan: sedang.** Ganti bila ada ukuran resmi.

**Hajar Aswad dari lantai, `kaaba.hajar_aswad_tinggi`: 1,5 m.** Al Jazeera Arab dan Okaz menulis sekitar 1,5 m. Dua situs lain menulis 1,10 m, salah satunya mengutip kitab sejarah Makkah. Tidak ada yang menyebut titik ukurnya, dan selisih 40 cm bisa berasal dari tepi bawah lawan tengah bingkai. **Keyakinan: rendah.** Cocokkan dengan foto berlisensi di PRD-23.

## Hijr Ismail

**Tinggi dinding, `hijr.dinding_tinggi`: 1,32 m.** Sumber masa kini berada di 1,30 sampai 1,33 m. Pengukuran 1901 memberi 1,23 m dari sisi dalam. Angka 0,90 m dari Wikipedia versi lama hampir pasti tertukar dengan tebal.

**Tebal dinding, `hijr.dinding_tebal`: 1,5 m.** Nilai kerja lama 0,90 m diganti. Ibrahim Rifat mengukur 1,52 m di atas dan 1,44 m di bawah, dan Wikipedia versi lama juga menulis 1,5 m. Tapak OSM memberi 1,25 m. Angka 0,90 m hanya ada di satu halaman Wikipedia. Dinding sudah direnovasi sejak 1901, jadi **keyakinan: sedang.**

**Kedalaman, `hijr.kedalaman_dalam`: 8,44 m.** Pengukuran 1901 dan pengukuran masa kini (8,465 m) hanya berbeda 2,5 cm. OSM memberi 8,87 m.

`hijr.jari_jari_dalam` (4,63 m) kini terisi dari OSM. Busurnya pas dengan lingkaran, galat 1 cm.

## Maqam Ibrahim

**Jarak ke Ka'bah, `maqam.jarak_ke_kaaba`: 9,34 m.** Diukur di OSM dari pusat Maqam ke dinding terdekat. Media Saudi menulis 10 sampai 11 m. Buku sejarah Makkah menulis 13,25 m dari syadzarwan dan 14 m dari Hajar Aswad, sedangkan OSM memberi 10,35 m dari Hajar Aswad. Dipilih OSM supaya letaknya selaras dengan Ka'bah dan Hijr dari peta yang sama. **Keyakinan: rendah.**

## Mas'a

**Panjang lintasan, `masaa.panjang_lintasan`: 394,5 m.** Program Pengalaman Jamaah Saudi menulis 394 m antar bukit dan 2.761,5 m untuk tujuh lintasan. Jalur sa'i di OSM membentang 395,0 m. Saudipedia menulis 375 m, dan titik nama Safa dan Marwah di OSM memang berjarak 375,1 m. Jadi keduanya bisa benar: 394,5 m antar titik balik jamaah, 375 m antar bukit. Angka kedua disimpan sebagai `masaa.jarak_bukit`. Angka 450 m di Wikipedia tidak didukung sumber lain.

## Masjidil Haram

**Jumlah menara, `haram.menara_jumlah`: 13.** Otoritas Dua Masjid Suci merinci 2 di Umrah, 2 di Raja Abdul Aziz, 2 di Al-Fath, 2 di Raja Fahd, 1 di Safa, dan 4 di Perluasan Ketiga. Saudipedia menulis 19, yaitu 13 ditambah 6 yang "sedang diselesaikan". Keenamnya adalah menara yang sama di tiga gerbang pertama, jadi kemungkinan terhitung dua kali.

**Tinggi menara.** Dugaan dua generasi menara benar, dan ternyata ada tiga kelompok. `haram.menara_tinggi` dihapus dan diganti:

- `haram.menara_tinggi_gerbang_utama`: 137 m, 6 menara. Wikipedia menulis 139 m.
- `haram.menara_tinggi_fahd_safa`: 98 m, 3 menara. Saudipedia menulis 89 m untuk semua menara lama.
- `haram.menara_tinggi_perluasan_ketiga`: 135 m, 4 menara. Tidak bertentangan.

**Luas, `haram.luas`: sekitar 1.500.000 m2.** Saudipedia menaksir angka ini setelah Perluasan Ketiga, mencakup semua lantai dan pelataran. Al-Watan menulis 1.371.000 m2 untuk luas lantai proyek perluasan. Angka lama 356.000 m2 berasal dari sebelum perluasan. Cakupannya berbeda-beda, jadi **angka ini hanya untuk teks, bukan geometri.**

## Mina dan Jamarat

**Luas Mina, `mina.luas`: 16,8 km2.** Saudipedia menyebutnya luas kawasan suci. Wikipedia menulis 20 km2. Hanya ada satu sumber Saudi.

**Jumlah tenda, `mina.jumlah_tenda`: 160.000.** Berasal dari Saudipedia. Sumber lain menulis "lebih dari 100.000". Keduanya **tidak cocok dengan luas tenda**: 160.000 tenda terkecil (48 m2) butuh 7,7 juta m2, sedangkan luas area tenda 2,5 juta m2 hanya muat sekitar 39.000 tenda baku 64 m2. Bisa jadi yang dihitung adalah bilik. Model Mina harus mengikuti luas dan modul, bukan jumlah ini.

**Ukuran modul tenda** selesai: "48, 64, dan 96" memang m2, dari modul 6 x 8, 8 x 8, dan 12 x 8 m.

**Jarak antar jamrah.** `jamarat.jarak_antar_jamarah` dipecah menjadi dua dan diukur dari OSM, karena sumber tertulis kebanyakan berasal dari sebelum jembatan baru:

- `jamarat.jarak_ula_wustha`: 153,1 m. WikiShia menulis 156 m, Wikipedia 135 m untuk sebelum 2004.
- `jamarat.jarak_wustha_aqabah`: 235,8 m. Wikipedia menulis 225 m untuk sebelum 2004. Angka 116 m di WikiShia kurang dari setengah jarak di OSM.

## Arafah

**Naiknya Jabal ar-Rahmah, `jabal_rahmah.naik`: 25 m.** Saudipedia menulis 65 m dan Wikipedia 70 m. Keduanya tidak cocok dengan Copernicus GLO-30: puncaknya 336 m di atas permukaan laut dan tanah di sekelilingnya 311 m. Halaman Wikipedia yang sama menyebut puncak 454 m, lebih dari 100 m di atas hasil radar. Radar bersel 30 m bisa memotong puncak sempit beberapa meter, tetapi tidak 40 m pada bukit selebar 180 m. **Keyakinan: tinggi untuk "jauh di bawah 65 m", sedang untuk angka persisnya.** Status B.

**Panjang `jabal_rahmah.panjang` 300 m dan keliling `jabal_rahmah.keliling` 640 m** berasal dari Saudipedia. Batu yang tampak di OSM bersisi terpanjang 186 m dan berkeliling 703 m. Model memakai tapak OSM, karena letak dan bentuknya bisa diperiksa di citra.

**Luas Namirah, `namirah.luas`: lebih dari 110.000 m2** menurut Saudipedia. Tapak bangunannya di OSM 89.881 m2. Selisihnya kemungkinan halaman luar, jadi model memakai tapak OSM.

## Temuan lain dari OSM

- **Titik asal lama bukan tepat di pusat Ka'bah.** Pusat tapak Ka'bah di OSM berada 1,84 m di barat dan 1,88 m di utara titik asal lama (21,4225, 39,8262), jadi bergeser 2,6 m. **Selesai:** pemilik proyek memutuskan titik asal dipindah ke pusat itu, lihat [keputusan 0005](keputusan/0005-titik-asal.md).
- **Arah Ka'bah:** sisi pintu, dari Hajar Aswad ke Iraqi, mengarah 326,3 derajat dari utara.
- **Sudut Hajar Aswad** 90,5 derajat. Ini mendukung asumsi 90 derajat di `data/kaaba-tapak.json`.
- **Sisi Hijr** 10,17 m di OSM, sedangkan registri 9,90 m. Registri dipertahankan karena bersumber dari pengukuran.

## Batas riset ini

Tidak ditemukan dokumen kontraktor atau survei resmi yang terbuka. Beberapa angka hanya bersandar pada satu asal yang dikutip banyak media. Halaman kantor berita SPA tidak bisa dibaca langsung, jadi isinya diambil dari media yang memuatnya.
