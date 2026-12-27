# Status

Diperbarui oleh Claude Code di akhir setiap PRD. Isi kolom: `belum`, `jalan`, `selesai`, `terblokir`, atau `menunggu manusia`.

| Urutan | PRD | Judul | Status | Bukti atau catatan |
|---|---|---|---|---|
| 1 | [PRD-00](prd/0-fondasi/PRD-00-piagam-produk.md) | Piagam produk dan batas "1:1" | selesai | 6 dari 6 tes lulus: `node --test "tests/docs/*.test.mjs"`. 88 istilah, ID unik. Tes ikut `pnpm check` sejak PRD-01. Glosarium masih `draf`: peninjau keagamaan perlu mengecek ejaan Arab dan arti istilah sebelum tampil ke pengguna |
| 2 | [PRD-01](prd/0-fondasi/PRD-01-fondasi-monorepo.md) | Fondasi monorepo, tooling, dan CI | selesai | Clone bersih lulus: `pnpm check` 4,8 detik (batas 60), engine 130 KB gzip (batas 500), kubus tampil di Edge desktop dan ukuran layar HP. `import React` di engine membuat lint gagal. [CI hijau dalam 24 detik](https://github.com/ByteBreakerGhost-69/makkah/actions/runs/51519249149) (batas 6 menit). Lint memakai oxlint karena typescript-eslint 8.77 belum mendukung TypeScript 7 |
| 3 | [PRD-02](prd/0-fondasi/PRD-02-spike-teknologi.md) | Spike: WebGPU, 3D Tiles, dan Blender headless | selesai | Ketiga asumsi LULUS di laptop GPU terintegrasi. Renderer v1: `WebGPURenderer` dengan kedalaman terbalik, 15-16 ms per frame di 1080p. Geometri kembali ke nilai awal setelah 824 tile. Blender: 5 varian, 0 galat validator. **Belum diuji:** Safari iOS, Chrome Android, dan Chrome desktop. Ukur di HP sebelum PRD-13 ditutup |
| 4 | [PRD-03](prd/0-fondasi/PRD-03-sistem-koordinat.md) | Sistem koordinat dan skala 1:1 | selesai | Vektor uji 6 dari 6 di TypeScript dan Python. Bolak-balik 10.000 titik di bawah 0,0001 mm. Getaran kubus 22,8 km dari Ka'bah paling buruk 0,06 piksel di WebGPU (batas 0,5). `mataf_elevasi_m` diisi PRD-07 |
| 5 | [PRD-04](prd/0-fondasi/PRD-04-registri-data-lisensi.md) | Registri sumber data, lisensi, dan jejak asal | selesai | Aset tanpa sumber dan sumber terlarang menghentikan `pnpm check` dan `pnpm build`. Sumber nonkomersial hanya menghentikan build. `/atribusi` memuat kalimat persis Pasal 6(b) dan 6(c) lisensi Copernicus. `pnpm data fetch` teruji dengan server lokal, data asli belum diunduh. **Sebelum kontrak:** ahli hukum mengecek ODbL, termasuk apakah landmark yang memakai tapak OSM ikut terkena |
| 6 | [PRD-05](prd/0-fondasi/PRD-05-registri-ukuran.md) | Registri ukuran landmark | selesai | 67 ukuran, 0 tanpa sumber: 51 bersumber, 12 konflik dengan alasan di `docs/ukuran-konflik.md`, 4 diukur dari OSM. Pembaca TypeScript dan Python mengikuti JSON yang sama. Keyakinan rendah: tinggi Hajar Aswad dan jarak Maqam. Titik asal yang bergeser 2,6 m sudah diperbaiki di PRD-07 |
| 7 | [PRD-06](prd/0-fondasi/PRD-06-pedoman-adab.md) | Pedoman adab dan tinjauan konten | menunggu manusia | AC-06.1 sampai 06.3 terbukti: `build:produksi` menolak draf, teks yang berbeda dari sumber menggagalkan CI, zona kamera tervalidasi. **AC-06.4:** cari minimal satu pembimbing ibadah atau ustaz, lalu catat di `data/peninjau.json`. Ini syarat sebelum rilis publik. PRD-23, 38, dan 41 bergantung pada PRD ini, jadi pemilik proyek memutuskan apakah ketiganya boleh mulai sebelum peninjau ada. **Juga menunggu:** persetujuan sumber teks Al-Qur'an (kandidat Tanzil) |
| 8 | [PRD-07](prd/1-data-kota/PRD-07-terrain-dem.md) | Terrain kota dari Copernicus DEM | selesai | RMSE di luar masker 0 m (batas 0,5). Tonjolan gedung terbesar dalam 400 m dari Ka'bah 2,5 m, sebelumnya 22,4 m (batas 3). 0 piksel celah di 20 sudut kamera WebGPU, dan 1.700 bila rok dimatikan. Mataf 291,8 m dari GLO-30, perkiraan tingkat C. 305 petak, 86 MB sebelum kompresi, build ulang identik. Titik asal dipindah ke pusat Ka'bah di OSM ([keputusan 0005](docs/keputusan/0005-titik-asal.md)). **Belum terbukti:** tinggi tanah di bawah gedung, karena tidak ada data pembanding; paling lemah di Abu Qubais. **Untuk ahli hukum:** apakah terrain ini turunan ODbL ([keputusan 0006](docs/keputusan/0006-terrain.md)) |
| 9 | [PRD-08](prd/1-data-kota/PRD-08-bangunan-kota.md) | Bangunan kota dari Overture dan OSM | belum | |
| 10 | [PRD-11](prd/1-data-kota/PRD-11-pipeline-3d-tiles.md) | Pipeline 3D Tiles dan LOD | belum | |
| 11 | [PRD-12](prd/1-data-kota/PRD-12-qa-akurasi.md) | QA akurasi geospasial | belum | |
| 12 | [PRD-13](prd/2-engine/PRD-13-renderer-inti.md) | Renderer inti dan tingkat kualitas | belum | |
| 13 | [PRD-14](prd/2-engine/PRD-14-streaming-memori.md) | Streaming tile dan anggaran memori | belum | |
| 14 | [PRD-15](prd/2-engine/PRD-15-kamera-navigasi.md) | Kamera dan navigasi | belum | |
| 15 | [PRD-17](prd/2-engine/PRD-17-langit-matahari.md) | Langit, matahari, bulan, dan waktu Makkah | belum | |
| 16 | [PRD-21](prd/2-engine/PRD-21-harness-visual.md) | Regresi visual dan profil performa | belum | |
| 17 | [PRD-22](prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) | Kit parametrik arsitektur Haram | belum | |
| 18 | [PRD-23](prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md) | Ka'bah dan Kiswah | belum | |
| 19 | [PRD-24](prd/3-masjidil-haram/PRD-24-hijr-maqam-zamzam.md) | Hijr Ismail, Maqam Ibrahim, dan penanda Zamzam | belum | |
| 20 | [PRD-25](prd/3-masjidil-haram/PRD-25-mataf.md) | Mataf dan lantai marmer | belum | |
| 21 | [PRD-26](prd/3-masjidil-haram/PRD-26-haram-lama.md) | Masjid lama: riwaq dan Perluasan Saudi | belum | |
| 22 | [PRD-30](prd/3-masjidil-haram/PRD-30-abraj-al-bait.md) | Abraj Al Bait dan menara jam | belum | |
| 23 | [PRD-38](prd/5-pengalaman/PRD-38-desain-ui.md) | Shell UI dan design system | belum | |
| 24 | [PRD-39](prd/5-pengalaman/PRD-39-muat-onboarding.md) | Layar muat dan orientasi pertama | belum | |
| 25 | [PRD-41](prd/5-pengalaman/PRD-41-hotspot-edukasi.md) | Hotspot dan konten edukasi | belum | |
| 26 | [PRD-52](prd/7-rilis/PRD-52-cdn-deploy.md) | CDN, deploy, dan lingkungan | belum | |
| 27 | [PRD-09](prd/1-data-kota/PRD-09-jalan-terowongan.md) | Jalan, terowongan, jalur pejalan kaki, dan tata guna lahan | belum | |
| 28 | [PRD-10](prd/1-data-kota/PRD-10-fasad-prosedural.md) | Generator fasad prosedural | belum | |
| 29 | [PRD-18](prd/2-engine/PRD-18-material-malam.md) | Material fisik dan pencahayaan malam | belum | |
| 30 | [PRD-20](prd/2-engine/PRD-20-audio-spasial.md) | Audio spasial | belum | |
| 31 | [PRD-27](prd/3-masjidil-haram/PRD-27-perluasan-abdullah.md) | Perluasan Raja Abdullah | belum | |
| 32 | [PRD-28](prd/3-masjidil-haram/PRD-28-masaa.md) | Mas'a, Safa, dan Marwah | belum | |
| 33 | [PRD-16](prd/2-engine/PRD-16-tabrakan-navmesh.md) | Tabrakan dan navmesh | belum | |
| 34 | [PRD-19](prd/2-engine/PRD-19-kerumunan-jamaah.md) | Kerumunan jamaah | belum | |
| 35 | [PRD-29](prd/3-masjidil-haram/PRD-29-menara-gerbang.md) | Menara, gerbang, dan pelataran luar | belum | |
| 36 | [PRD-31](prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) | Kawasan sekitar Haram | belum | |
| 37 | [PRD-32](prd/4-masyair-kota/PRD-32-mina-tenda.md) | Mina dan kota tenda | belum | |
| 38 | [PRD-33](prd/4-masyair-kota/PRD-33-jamarat.md) | Kompleks Jamarat | belum | |
| 39 | [PRD-34](prd/4-masyair-kota/PRD-34-muzdalifah.md) | Muzdalifah dan Masy'aril Haram | belum | |
| 40 | [PRD-35](prd/4-masyair-kota/PRD-35-arafah.md) | Arafah: Jabal ar-Rahmah dan Namirah | belum | |
| 41 | [PRD-36](prd/4-masyair-kota/PRD-36-situs-sejarah.md) | Situs bersejarah kota | belum | |
| 42 | [PRD-37](prd/4-masyair-kota/PRD-37-koridor-transportasi.md) | Koridor antar situs dan transportasi | belum | |
| 43 | [PRD-40](prd/5-pengalaman/PRD-40-peta-pencarian.md) | Peta mini, pencarian, dan teleport | belum | |
| 44 | [PRD-42](prd/5-pengalaman/PRD-42-tur-terpandu.md) | Tur terpandu | belum | |
| 45 | [PRD-44](prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md) | Multibahasa dan aksesibilitas | belum | |
| 46 | [PRD-45](prd/5-pengalaman/PRD-45-mode-foto-berbagi.md) | Mode foto dan berbagi | belum | |
| 47 | [PRD-46](prd/6-bisnis-travel/PRD-46-api-tenant.md) | API, autentikasi, dan multi-tenant | belum | |
| 48 | [PRD-43](prd/5-pengalaman/PRD-43-mode-pembimbing.md) | Mode pembimbing untuk manasik kelompok | belum | |
| 49 | [PRD-47](prd/6-bisnis-travel/PRD-47-white-label.md) | Situs bermerek biro | belum | |
| 50 | [PRD-48](prd/6-bisnis-travel/PRD-48-hotel-jarak.md) | Hotel, paket, dan jarak sebenarnya ke Haram | belum | |
| 51 | [PRD-49](prd/6-bisnis-travel/PRD-49-prospek-whatsapp.md) | Prospek WhatsApp dan laporan biro | belum | |
| 52 | [PRD-50](prd/6-bisnis-travel/PRD-50-harga-penagihan.md) | Paket harga dan penagihan | belum | |
| 53 | [PRD-51](prd/7-rilis/PRD-51-pwa-luring.md) | PWA dan cache luring | belum | |
| 54 | [PRD-53](prd/7-rilis/PRD-53-keamanan-privasi.md) | Keamanan dan privasi | belum | |
| 55 | [PRD-54](prd/7-rilis/PRD-54-analitik-observabilitas.md) | Analitik dan observabilitas | belum | |
| 56 | [PRD-55](prd/7-rilis/PRD-55-gate-rilis.md) | QA perangkat dan gerbang rilis | belum | |
| 57 | [PRD-56](prd/7-rilis/PRD-56-portofolio-seo.md) | Halaman portofolio, studi kasus, dan SEO | belum | |

## Serah terima 26 Desember 2026, branch `prd-mvp`

Pengerjaan berhenti karena batas pemakaian, bukan karena selesai. Tabel di atas belum diperbarui untuk PRD di bawah ini.

**Sudah berjalan dan diuji otomatis:** 08, 11 sampai 17, 21 sampai 26, 30, 38, 39 (jalur MVP), ditambah 09, 32 sampai 35, dan rel layang dari 37 dalam bentuk awal. Kriteria tiap PRD belum dicentang satu per satu.

**Diketahui belum beres:**

- Figur orang (PRD-19) dihapus atas permintaan pemilik proyek pada 27 Desember 2026. Kodenya masih ada di riwayat git, commit `728f739`.
- Bangunan diperinci pada 27 Desember 2026: gerbang, serambi, kubah, menara, atap, dan hotel. Hiasannya rekonstruksi tingkat C; ukuran pokoknya tetap mengikuti registri.
- Gambar acuan `tests/visual/acuan` dibuat sebelum jalan, tenda, dan hiasan bangunan ada. Periksa dengan `pnpm visual`, lalu `pnpm visual --terima`.
- `apps/web/public/dunia/` tidak ikut git, jadi klon baru harus membangun pipeline dulu. Tes browser belum dijalankan di CI.
- Jamarat: tebal dinding jamrah, letak muara ramp, dan tata kolom tidak bersumber (tingkat C). Mode potongan (AC-33.4) belum ada.
- Namirah: menara keenam, empat gerbang, dan letak kubah adalah perkiraan (tingkat C).
- `docs/qa/akurasi.json` belum mencakup landmark manasik.

**Belum dikerjakan:** 10, 18, 20, 27 sampai 29, 31, 36, 40 (peta mini), 41 (tinjauan), 42 sampai 56.

**Menunggu manusia:** peninjau ibadah untuk hotspot, uji di HP asli, penguji lansia, persetujuan sumber teks Al-Qur'an, akun hosting, dan pemeriksaan lisensi ODbL serta Copernicus.
