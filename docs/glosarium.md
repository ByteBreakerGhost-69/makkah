# Glosarium

Satu istilah punya satu ID kode. Pakai ID ini di nama berkas, kunci JSON, dan variabel. Ejaan Indonesia di kolom kedua dipakai di seluruh UI.

**Status konten: `draf`.** Ejaan Arab dan arti istilah ibadah perlu dicek peninjau keagamaan (PRD-06) sebelum tampil ke pengguna.

Aturan ID:

- Huruf kecil, angka, dan garis bawah saja.
- ID tidak berubah setelah dipakai, walaupun ejaan tampilannya berubah.
- ID di `data/ukuran.json` berbentuk `<id glosarium>.<ukuran>`, misalnya `kaaba.tinggi`. Jadi `abraj.safa` adalah menara hotel, sedangkan `safa` adalah bukitnya.
- Kolom "Ejaan lain" menjadi bahan pencarian di PRD-40.

## Kota dan masyair

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `makkah` | Makkah | مكة المكرمة | Makkah | Mekah, Mekkah, Mecca | Kota tempat Masjidil Haram berada |
| `tanah_haram` | Tanah Haram | الحرم | Haram boundary | tanah suci | Wilayah suci di sekitar Makkah yang punya batas dan ketentuan khusus |
| `miqat` | Miqat | ميقات | Miqat | mikat | Batas tempat dan waktu untuk memulai ihram |
| `masyair` | Masyair | المشاعر المقدسة | Holy Sites | masya'ir, mashaer | Sebutan bersama untuk Mina, Muzdalifah, dan Arafah |
| `mina` | Mina | منى | Mina | Muna | Lembah kota tenda tempat jamaah haji bermalam |
| `jamarat` | Jamarat | الجمرات | Jamarat | jumrah, jamrat | Kompleks tiga jamrah di Mina |
| `jamrah_ula` | Jamrah Ula | الجمرة الأولى | First Jamrah | jumrah ula, sughra | Jamrah pertama dari arah Mina |
| `jamrah_wustha` | Jamrah Wustha | الجمرة الوسطى | Middle Jamrah | jumrah wusta | Jamrah kedua, di tengah |
| `jamrah_aqabah` | Jamrah Aqabah | جمرة العقبة | Jamrah al-Aqabah | jumrah aqobah, kubra | Jamrah ketiga, paling dekat ke arah Makkah |
| `masjid_khayf` | Masjid Al-Khayf | مسجد الخيف | Al-Khayf Mosque | khaif, kheif | Masjid di Mina |
| `muzdalifah` | Muzdalifah | مزدلفة | Muzdalifah | muzdalifa, musdalifah | Kawasan terbuka di antara Mina dan Arafah |
| `masyaril_haram` | Masy'aril Haram | المشعر الحرام | Al-Mash'ar Al-Haram | masyaril haram | Tempat di Muzdalifah yang kini ditandai sebuah masjid |
| `wadi_muhassir` | Lembah Muhassir | وادي محسر | Wadi Muhassir | muhasir | Lembah peralihan antara Muzdalifah dan Mina |
| `arafah` | Arafah | عرفة | Arafat | Arafat, Arofah | Padang tempat wukuf |
| `jabal_rahmah` | Jabal ar-Rahmah | جبل الرحمة | Mount of Mercy | jabal rahmah | Bukit granit di Arafah dengan tugu di puncaknya |
| `kereta` | Kereta Masyair | قطار المشاعر | Mashaer Metro | kereta masyair, metro mashaer | Rel layang yang menghubungkan Arafah, Muzdalifah, dan Mina pada musim haji |
| `namirah` | Masjid Namirah | مسجد نمرة | Namirah Mosque | namira | Masjid besar di Arafah |

## Ka'bah

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `kaaba` | Ka'bah | الكعبة المشرفة | Kaaba | kabah, kaaba, ka'aba | Bangunan di pusat Masjidil Haram dan titik asal koordinat proyek |
| `hajar_aswad` | Hajar Aswad | الحجر الأسود | Black Stone | hajr aswad | Batu di sudut timur Ka'bah; juga nama sudutnya |
| `iraqi` | Rukun Iraqi | الركن العراقي | Iraqi Corner | rukun irak | Sudut di ujung sisi pintu. Saudipedia menyebutnya "Levantine" (lihat PRD-05) |
| `syami` | Rukun Syami | الركن الشامي | Levantine Corner | rukun syam | Sudut di antara sisi Hijr dan sisi barat daya. Saudipedia menyebutnya "Western" (lihat PRD-05) |
| `yamani` | Rukun Yamani | الركن اليماني | Yemeni Corner | rukun yaman | Sudut sebelum Hajar Aswad menurut arah tawaf |
| `pintu_kaaba` | Pintu Ka'bah | باب الكعبة | Kaaba Door | babul ka'bah | Pintu di sisi Hajar Aswad-Iraqi |
| `multazam` | Multazam | الملتزم | Multazam | multazim | Bagian dinding di antara Hajar Aswad dan pintu Ka'bah |
| `kiswah` | Kiswah | كسوة الكعبة | Kiswah | kiswa | Kain hitam penutup Ka'bah |
| `hizam` | Hizam | حزام الكعبة | Kiswah belt | sabuk kiswah | Pita bersulam yang melingkari Kiswah |
| `sitarah` | Sitarah | ستارة باب الكعبة | Door curtain | sitara, burqu' | Tirai bersulam di pintu Ka'bah |
| `mizab` | Mizab | ميزاب الكعبة | Mizab | talang emas | Talang air di atas sisi Hijr |
| `syadzarwan` | Syadzarwan | الشاذروان | Shadharwan | syazarwan | Alas marmer di kaki dinding Ka'bah |

## Masjidil Haram

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `haram` | Masjidil Haram | المسجد الحرام | Grand Mosque | masjid al-haram, haram | Masjid yang mengelilingi Ka'bah |
| `hijr` | Hijr Ismail | حجر إسماعيل | Hijr Ismail | hijir ismail, hatim | Area di balik dinding setengah lingkaran di sisi Iraqi-Syami |
| `maqam` | Maqam Ibrahim | مقام إبراهيم | Station of Ibrahim | makam ibrahim | Batu dalam kotak kaca di sisi pintu Ka'bah |
| `zamzam` | Zamzam | زمزم | Zamzam | zam-zam | Sumur di bawah Mataf |
| `mataf` | Mataf | المطاف | Mataf | mathaf | Pelataran tempat tawaf |
| `saf` | Saf | صف | Prayer row | shaf | Barisan salat |
| `riwaq` | Riwaq | رواق | Arcade | rawaq, riwak | Serambi berlengkung yang menghadap Mataf |
| `haram_lama` | Masjid lama | المبنى القديم | Older mosque building | bangunan lama | Riwaq dan bangunan Haram di luar perluasan Raja Abdullah |
| `haram_fahd` | Perluasan Raja Fahd | توسعة الملك فهد | King Fahd Expansion | king fahd | Perluasan dengan tiga kubah di atapnya |
| `haram_abdullah` | Perluasan Raja Abdullah | توسعة الملك عبد الله | King Abdullah Expansion | king abdullah | Perluasan besar Masjidil Haram |
| `masaa` | Mas'a | المسعى | Mas'a | masa, mas'aa | Lorong tempat sa'i |
| `safa` | Safa | الصفا | Safa | sofa, shafa | Bukit di ujung selatan Mas'a |
| `marwah` | Marwah | المروة | Marwah | marwa | Bukit di ujung utara Mas'a |
| `lampu_hijau` | Lampu hijau | الميلان الأخضران | Green markers | pilar hijau | Penanda bagian Mas'a tempat jamaah pria berlari kecil |
| `menara` | Menara | مئذنة | Minaret | minaret | Menara masjid |
| `gerbang` | Gerbang | باب | Gate | bab, pintu | Pintu masuk bernomor ke Masjidil Haram |
| `pelataran` | Pelataran | ساحة | Plaza | halaman | Area terbuka di luar bangunan masjid |
| `kubah` | Kubah | قبة | Dome | qubah | Atap lengkung di atas bangunan |
| `mashrabiya` | Mashrabiya | مشربية | Mashrabiya | masyrabiyah | Kisi berpola geometris pada bukaan |
| `kiblat` | Kiblat | القبلة | Qibla | qiblat | Arah menghadap Ka'bah saat salat |

## Kawasan sekitar

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `abraj` | Abraj Al Bait | أبراج البيت | Abraj Al Bait | zamzam tower | Kompleks tujuh menara di selatan Masjidil Haram |
| `menara_jam` | Menara jam | برج الساعة | Clock Tower | clock tower | Menara tertinggi di Abraj Al Bait |
| `ajyad` | Ajyad | أجياد | Ajyad | ajiad, jiyad | Kawasan di sekitar Haram |
| `misfalah` | Misfalah | المسفلة | Misfalah | misfala | Kawasan di sekitar Haram |
| `jabal_omar` | Jabal Omar | جبل عمر | Jabal Omar | jabal umar | Kawasan di sekitar Haram |
| `syubaikah` | Syubaikah | الشبيكة | Shubaikah | shubaika | Kawasan di sekitar Haram |
| `hafayer` | Hafayer | الحفاير | Hafayer | hafair | Kawasan di sekitar Haram |
| `syib_amir` | Syib Amir | شعب عامر | Shi'b Amir | gazza | Kawasan di sekitar Haram, digabung dengan Gazza di PRD-31 |

## Situs bersejarah

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `jabal_nur` | Jabal Nur | جبل النور | Jabal al-Nour | jabal nour | Bukit tempat Gua Hira berada |
| `gua_hira` | Gua Hira | غار حراء | Cave of Hira | goa hira | Gua di dekat puncak Jabal Nur |
| `jabal_tsur` | Jabal Tsur | جبل ثور | Jabal Thawr | jabal tsaur, jabal sur | Bukit di selatan Makkah |
| `masjid_aisyah` | Masjid Aisyah | مسجد عائشة | Masjid Aisha | tan'im, taneem | Masjid di Tan'im, tempat umum memulai ihram umrah dari Makkah |
| `jannatul_mualla` | Jannatul Mu'alla | مقبرة المعلاة | Al-Mu'alla Cemetery | ma'la, mala | Pemakaman lama di Makkah |
| `masjid_jin` | Masjid Jin | مسجد الجن | Masjid al-Jinn | masjid al jin | Masjid di dekat Jannatul Mu'alla |
| `masjid_baiah` | Masjid Al-Bai'ah | مسجد البيعة | Masjid al-Bay'ah | baiat, bai'at | Masjid di dekat Jamarat |
| `masjid_jiranah` | Masjid Ji'ranah | مسجد الجعرانة | Masjid al-Ji'ranah | jironah, juranah | Masjid di luar kota, salah satu tempat memulai ihram umrah |

## Ibadah dan jamaah

Artinya sengaja singkat dan netral. Rincian fikih mengikuti pembimbing masing-masing.

| ID kode | Indonesia | Arab | Inggris | Ejaan lain | Arti |
|---|---|---|---|---|---|
| `umrah` | Umrah | العمرة | Umrah | umroh | Ibadah ke Makkah yang bisa dilakukan sepanjang tahun |
| `haji` | Haji | الحج | Hajj | hajj | Ibadah ke Makkah dan masyair pada bulan Zulhijah |
| `manasik` | Manasik | المناسك | Hajj and Umrah rites | - | Tata cara haji dan umrah; juga pembekalannya |
| `ihram` | Ihram | الإحرام | Ihram | ihrom | Keadaan setelah berniat haji atau umrah; juga sebutan pakaiannya |
| `talbiyah` | Talbiyah | التلبية | Talbiyah | labbaik | Bacaan yang diucapkan selama ihram |
| `tawaf` | Tawaf | الطواف | Tawaf | thawaf, towaf | Mengelilingi Ka'bah tujuh putaran |
| `sai` | Sa'i | السعي | Sa'i | sai, sa'yu | Berjalan tujuh lintasan antara Safa dan Marwah |
| `tahalul` | Tahalul | التحلل | Tahallul | tahallul | Keluar dari keadaan ihram |
| `wukuf` | Wukuf | الوقوف بعرفة | Standing at Arafat | wuquf | Berdiam di Arafah pada 9 Zulhijah |
| `mabit` | Mabit | المبيت | Overnight stay | bermalam | Bermalam di Muzdalifah atau Mina |
| `lempar_jamrah` | Lempar jamrah | رمي الجمرات | Stoning of the Jamarat | lempar jumrah | Melempar kerikil di jamrah saat haji |
| `ziarah` | Ziarah | زيارة | Visit | ziyarah | Kunjungan ke situs bersejarah |
| `zulhijah` | Zulhijah | ذو الحجة | Dhu al-Hijjah | dzulhijjah | Bulan kedua belas kalender Hijriah |
| `jamaah` | Jamaah | الحجاج والمعتمرون | Pilgrims | jemaah | Orang yang menjalankan haji atau umrah |
| `pembimbing` | Pembimbing ibadah | المرشد | Guide | muthawif, mutawif | Orang yang mendampingi ibadah jamaah |
| `maktab` | Maktab | مكتب | Service office | - | Kantor layanan yang mengurus kelompok jamaah haji |
| `wudu` | Wudu | الوضوء | Ablution | wudhu | Bersuci sebelum salat |

## Istilah produk

Bagian ini tidak punya padanan Arab karena hanya dipakai di kode dan UI.

| ID kode | Indonesia | Inggris | Arti |
|---|---|---|---|
| `akurasi` | Tingkat akurasi | Accuracy tier | A, B, atau C menurut [piagam](piagam.md) |
| `ukuran` | Ukuran | Dimension | Entri di `data/ukuran.json` |
| `sumber` | Sumber | Source | Entri di `data/sumber.json` atau tautan rujukan |
| `hotspot` | Titik info | Hotspot | Titik di dunia yang membuka panel penjelasan |
| `tur` | Tur | Tour | Rangkaian perhentian kamera dengan narasi |
| `spawn_utama` | Titik muncul utama | Main spawn | Posisi pertama pengguna di tepi Mataf |
| `biro` | Biro travel | Travel agency | Pelanggan bisnis yang memakai situs bermerek |
