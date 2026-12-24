# Urutan pengerjaan

Kerjakan jalur MVP sampai selesai sebelum menyentuh sisanya. PRD dalam satu gelombang tidak saling bergantung, jadi boleh dikerjakan paralel di git worktree terpisah.

## Jalur MVP (26 PRD)

1. [PRD-00](prd/0-fondasi/PRD-00-piagam-produk.md) Piagam produk dan batas "1:1"
2. [PRD-01](prd/0-fondasi/PRD-01-fondasi-monorepo.md) Fondasi monorepo, tooling, dan CI
3. [PRD-02](prd/0-fondasi/PRD-02-spike-teknologi.md) Spike: WebGPU, 3D Tiles, dan Blender headless; [PRD-03](prd/0-fondasi/PRD-03-sistem-koordinat.md) Sistem koordinat dan skala 1:1; [PRD-04](prd/0-fondasi/PRD-04-registri-data-lisensi.md) Registri sumber data, lisensi, dan jejak asal; [PRD-06](prd/0-fondasi/PRD-06-pedoman-adab.md) Pedoman adab dan tinjauan konten
4. [PRD-05](prd/0-fondasi/PRD-05-registri-ukuran.md) Registri ukuran landmark; [PRD-07](prd/1-data-kota/PRD-07-terrain-dem.md) Terrain kota dari Copernicus DEM; [PRD-13](prd/2-engine/PRD-13-renderer-inti.md) Renderer inti dan tingkat kualitas; [PRD-38](prd/5-pengalaman/PRD-38-desain-ui.md) Shell UI dan design system
5. [PRD-08](prd/1-data-kota/PRD-08-bangunan-kota.md) Bangunan kota dari Overture dan OSM; [PRD-15](prd/2-engine/PRD-15-kamera-navigasi.md) Kamera dan navigasi; [PRD-17](prd/2-engine/PRD-17-langit-matahari.md) Langit, matahari, bulan, dan waktu Makkah
6. [PRD-11](prd/1-data-kota/PRD-11-pipeline-3d-tiles.md) Pipeline 3D Tiles dan LOD
7. [PRD-12](prd/1-data-kota/PRD-12-qa-akurasi.md) QA akurasi geospasial; [PRD-14](prd/2-engine/PRD-14-streaming-memori.md) Streaming tile dan anggaran memori
8. [PRD-21](prd/2-engine/PRD-21-harness-visual.md) Regresi visual dan profil performa; [PRD-52](prd/7-rilis/PRD-52-cdn-deploy.md) CDN, deploy, dan lingkungan
9. [PRD-22](prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) Kit parametrik arsitektur Haram; [PRD-39](prd/5-pengalaman/PRD-39-muat-onboarding.md) Layar muat dan orientasi pertama
10. [PRD-23](prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md) Ka'bah dan Kiswah; [PRD-30](prd/3-masjidil-haram/PRD-30-abraj-al-bait.md) Abraj Al Bait dan menara jam
11. [PRD-24](prd/3-masjidil-haram/PRD-24-hijr-maqam-zamzam.md) Hijr Ismail, Maqam Ibrahim, dan penanda Zamzam; [PRD-25](prd/3-masjidil-haram/PRD-25-mataf.md) Mataf dan lantai marmer
12. [PRD-26](prd/3-masjidil-haram/PRD-26-haram-lama.md) Masjid lama: riwaq dan Perluasan Saudi; [PRD-41](prd/5-pengalaman/PRD-41-hotspot-edukasi.md) Hotspot dan konten edukasi

## Setelah MVP (31 PRD)

1. [PRD-09](prd/1-data-kota/PRD-09-jalan-terowongan.md) Jalan, terowongan, jalur pejalan kaki, dan tata guna lahan; [PRD-10](prd/1-data-kota/PRD-10-fasad-prosedural.md) Generator fasad prosedural; [PRD-20](prd/2-engine/PRD-20-audio-spasial.md) Audio spasial; [PRD-27](prd/3-masjidil-haram/PRD-27-perluasan-abdullah.md) Perluasan Raja Abdullah; [PRD-28](prd/3-masjidil-haram/PRD-28-masaa.md) Mas'a, Safa, dan Marwah; [PRD-29](prd/3-masjidil-haram/PRD-29-menara-gerbang.md) Menara, gerbang, dan pelataran luar; [PRD-32](prd/4-masyair-kota/PRD-32-mina-tenda.md) Mina dan kota tenda; [PRD-35](prd/4-masyair-kota/PRD-35-arafah.md) Arafah: Jabal ar-Rahmah dan Namirah; [PRD-36](prd/4-masyair-kota/PRD-36-situs-sejarah.md) Situs bersejarah kota; [PRD-40](prd/5-pengalaman/PRD-40-peta-pencarian.md) Peta mini, pencarian, dan teleport; [PRD-44](prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md) Multibahasa dan aksesibilitas; [PRD-45](prd/5-pengalaman/PRD-45-mode-foto-berbagi.md) Mode foto dan berbagi; [PRD-46](prd/6-bisnis-travel/PRD-46-api-tenant.md) API, autentikasi, dan multi-tenant; [PRD-54](prd/7-rilis/PRD-54-analitik-observabilitas.md) Analitik dan observabilitas
2. [PRD-18](prd/2-engine/PRD-18-material-malam.md) Material fisik dan pencahayaan malam; [PRD-16](prd/2-engine/PRD-16-tabrakan-navmesh.md) Tabrakan dan navmesh; [PRD-33](prd/4-masyair-kota/PRD-33-jamarat.md) Kompleks Jamarat; [PRD-34](prd/4-masyair-kota/PRD-34-muzdalifah.md) Muzdalifah dan Masy'aril Haram; [PRD-47](prd/6-bisnis-travel/PRD-47-white-label.md) Situs bermerek biro; [PRD-53](prd/7-rilis/PRD-53-keamanan-privasi.md) Keamanan dan privasi; [PRD-56](prd/7-rilis/PRD-56-portofolio-seo.md) Halaman portofolio, studi kasus, dan SEO
3. [PRD-19](prd/2-engine/PRD-19-kerumunan-jamaah.md) Kerumunan jamaah; [PRD-31](prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) Kawasan sekitar Haram; [PRD-37](prd/4-masyair-kota/PRD-37-koridor-transportasi.md) Koridor antar situs dan transportasi; [PRD-49](prd/6-bisnis-travel/PRD-49-prospek-whatsapp.md) Prospek WhatsApp dan laporan biro; [PRD-50](prd/6-bisnis-travel/PRD-50-harga-penagihan.md) Paket harga dan penagihan
4. [PRD-42](prd/5-pengalaman/PRD-42-tur-terpandu.md) Tur terpandu; [PRD-48](prd/6-bisnis-travel/PRD-48-hotel-jarak.md) Hotel, paket, dan jarak sebenarnya ke Haram
5. [PRD-43](prd/5-pengalaman/PRD-43-mode-pembimbing.md) Mode pembimbing untuk manasik kelompok; [PRD-51](prd/7-rilis/PRD-51-pwa-luring.md) PWA dan cache luring
6. [PRD-55](prd/7-rilis/PRD-55-gate-rilis.md) QA perangkat dan gerbang rilis

## Peta ketergantungan jalur MVP

```mermaid
flowchart LR
  P00["00 Piagam produk dan batas 1:1"]
  P01["01 Fondasi monorepo, tooling, dan CI"]
  P02["02 Spike: WebGPU, 3D Tiles, dan Blender headless"]
  P03["03 Sistem koordinat dan skala 1:1"]
  P04["04 Registri sumber data, lisensi, dan jejak asal"]
  P05["05 Registri ukuran landmark"]
  P06["06 Pedoman adab dan tinjauan konten"]
  P07["07 Terrain kota dari Copernicus DEM"]
  P08["08 Bangunan kota dari Overture dan OSM"]
  P11["11 Pipeline 3D Tiles dan LOD"]
  P12["12 QA akurasi geospasial"]
  P13["13 Renderer inti dan tingkat kualitas"]
  P14["14 Streaming tile dan anggaran memori"]
  P15["15 Kamera dan navigasi"]
  P17["17 Langit, matahari, bulan, dan waktu Makkah"]
  P21["21 Regresi visual dan profil performa"]
  P22["22 Kit parametrik arsitektur Haram"]
  P23["23 Ka'bah dan Kiswah"]
  P24["24 Hijr Ismail, Maqam Ibrahim, dan penanda Zamzam"]
  P25["25 Mataf dan lantai marmer"]
  P26["26 Masjid lama: riwaq dan Perluasan Saudi"]
  P30["30 Abraj Al Bait dan menara jam"]
  P38["38 Shell UI dan design system"]
  P39["39 Layar muat dan orientasi pertama"]
  P41["41 Hotspot dan konten edukasi"]
  P52["52 CDN, deploy, dan lingkungan"]
  P00 --> P01
  P01 --> P02
  P01 --> P03
  P01 --> P04
  P03 --> P05
  P04 --> P05
  P01 --> P06
  P03 --> P07
  P04 --> P07
  P03 --> P08
  P04 --> P08
  P07 --> P08
  P02 --> P11
  P07 --> P11
  P08 --> P11
  P05 --> P12
  P11 --> P12
  P02 --> P13
  P03 --> P13
  P11 --> P14
  P13 --> P14
  P13 --> P15
  P13 --> P17
  P13 --> P21
  P14 --> P21
  P15 --> P21
  P02 --> P22
  P05 --> P22
  P21 --> P22
  P06 --> P23
  P22 --> P23
  P23 --> P24
  P22 --> P25
  P23 --> P25
  P25 --> P26
  P11 --> P30
  P22 --> P30
  P01 --> P38
  P06 --> P38
  P14 --> P39
  P21 --> P39
  P38 --> P39
  P06 --> P41
  P15 --> P41
  P24 --> P41
  P38 --> P41
  P01 --> P52
  P14 --> P52
```
