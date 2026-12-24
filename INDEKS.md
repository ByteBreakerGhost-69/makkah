# Indeks PRD

57 PRD dalam 8 fase. 26 di antaranya membentuk jalur MVP.

## Fase 0: Fondasi

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-00](prd/0-fondasi/PRD-00-piagam-produk.md) | Piagam produk dan batas "1:1" | - | ya | high |
| [PRD-01](prd/0-fondasi/PRD-01-fondasi-monorepo.md) | Fondasi monorepo, tooling, dan CI | 00 | ya | high |
| [PRD-02](prd/0-fondasi/PRD-02-spike-teknologi.md) | Spike: WebGPU, 3D Tiles, dan Blender headless | 01 | ya | high |
| [PRD-03](prd/0-fondasi/PRD-03-sistem-koordinat.md) | Sistem koordinat dan skala 1:1 | 01 | ya | high |
| [PRD-04](prd/0-fondasi/PRD-04-registri-data-lisensi.md) | Registri sumber data, lisensi, dan jejak asal | 01 | ya | high |
| [PRD-05](prd/0-fondasi/PRD-05-registri-ukuran.md) | Registri ukuran landmark | 03, 04 | ya | ultracode |
| [PRD-06](prd/0-fondasi/PRD-06-pedoman-adab.md) | Pedoman adab dan tinjauan konten | 01 | ya | high |

## Fase 1: Data kota

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-07](prd/1-data-kota/PRD-07-terrain-dem.md) | Terrain kota dari Copernicus DEM | 03, 04 | ya | high |
| [PRD-08](prd/1-data-kota/PRD-08-bangunan-kota.md) | Bangunan kota dari Overture dan OSM | 03, 04, 07 | ya | high |
| [PRD-09](prd/1-data-kota/PRD-09-jalan-terowongan.md) | Jalan, terowongan, jalur pejalan kaki, dan tata guna lahan | 07, 08 |  | high |
| [PRD-10](prd/1-data-kota/PRD-10-fasad-prosedural.md) | Generator fasad prosedural | 08 |  | ultracode |
| [PRD-11](prd/1-data-kota/PRD-11-pipeline-3d-tiles.md) | Pipeline 3D Tiles dan LOD | 02, 07, 08 | ya | high |
| [PRD-12](prd/1-data-kota/PRD-12-qa-akurasi.md) | QA akurasi geospasial | 05, 11 | ya | high |

## Fase 2: Engine 3D

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-13](prd/2-engine/PRD-13-renderer-inti.md) | Renderer inti dan tingkat kualitas | 02, 03 | ya | high |
| [PRD-14](prd/2-engine/PRD-14-streaming-memori.md) | Streaming tile dan anggaran memori | 11, 13 | ya | high |
| [PRD-15](prd/2-engine/PRD-15-kamera-navigasi.md) | Kamera dan navigasi | 13 | ya | high |
| [PRD-16](prd/2-engine/PRD-16-tabrakan-navmesh.md) | Tabrakan dan navmesh | 14, 15, 28 |  | high |
| [PRD-17](prd/2-engine/PRD-17-langit-matahari.md) | Langit, matahari, bulan, dan waktu Makkah | 13 | ya | high |
| [PRD-18](prd/2-engine/PRD-18-material-malam.md) | Material fisik dan pencahayaan malam | 10, 13, 17, 26 |  | high |
| [PRD-19](prd/2-engine/PRD-19-kerumunan-jamaah.md) | Kerumunan jamaah | 16, 25 |  | high |
| [PRD-20](prd/2-engine/PRD-20-audio-spasial.md) | Audio spasial | 06, 15 |  | high |
| [PRD-21](prd/2-engine/PRD-21-harness-visual.md) | Regresi visual dan profil performa | 13, 14, 15 | ya | high |

## Fase 3: Masjidil Haram dan sekitarnya

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-22](prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) | Kit parametrik arsitektur Haram | 02, 05, 21 | ya | ultracode |
| [PRD-23](prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md) | Ka'bah dan Kiswah | 06, 22 | ya | high |
| [PRD-24](prd/3-masjidil-haram/PRD-24-hijr-maqam-zamzam.md) | Hijr Ismail, Maqam Ibrahim, dan penanda Zamzam | 23 | ya | high |
| [PRD-25](prd/3-masjidil-haram/PRD-25-mataf.md) | Mataf dan lantai marmer | 22, 23 | ya | high |
| [PRD-26](prd/3-masjidil-haram/PRD-26-haram-lama.md) | Masjid lama: riwaq dan Perluasan Saudi | 25 | ya | ultracode |
| [PRD-27](prd/3-masjidil-haram/PRD-27-perluasan-abdullah.md) | Perluasan Raja Abdullah | 26 |  | ultracode |
| [PRD-28](prd/3-masjidil-haram/PRD-28-masaa.md) | Mas'a, Safa, dan Marwah | 26 |  | high |
| [PRD-29](prd/3-masjidil-haram/PRD-29-menara-gerbang.md) | Menara, gerbang, dan pelataran luar | 22, 26 |  | high |
| [PRD-30](prd/3-masjidil-haram/PRD-30-abraj-al-bait.md) | Abraj Al Bait dan menara jam | 11, 22 | ya | high |
| [PRD-31](prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) | Kawasan sekitar Haram | 10, 16, 30 |  | ultracode |

## Fase 4: Masyair dan situs kota

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-32](prd/4-masyair-kota/PRD-32-mina-tenda.md) | Mina dan kota tenda | 07, 11, 22 |  | high |
| [PRD-33](prd/4-masyair-kota/PRD-33-jamarat.md) | Kompleks Jamarat | 22, 32 |  | high |
| [PRD-34](prd/4-masyair-kota/PRD-34-muzdalifah.md) | Muzdalifah dan Masy'aril Haram | 32 |  | high |
| [PRD-35](prd/4-masyair-kota/PRD-35-arafah.md) | Arafah: Jabal ar-Rahmah dan Namirah | 07, 11, 22 |  | high |
| [PRD-36](prd/4-masyair-kota/PRD-36-situs-sejarah.md) | Situs bersejarah kota | 07, 22 |  | ultracode |
| [PRD-37](prd/4-masyair-kota/PRD-37-koridor-transportasi.md) | Koridor antar situs dan transportasi | 09, 33, 34, 35 |  | high |

## Fase 5: Pengalaman pengguna

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-38](prd/5-pengalaman/PRD-38-desain-ui.md) | Shell UI dan design system | 01, 06 | ya | high |
| [PRD-39](prd/5-pengalaman/PRD-39-muat-onboarding.md) | Layar muat dan orientasi pertama | 14, 21, 38 | ya | high |
| [PRD-40](prd/5-pengalaman/PRD-40-peta-pencarian.md) | Peta mini, pencarian, dan teleport | 05, 15, 38 |  | high |
| [PRD-41](prd/5-pengalaman/PRD-41-hotspot-edukasi.md) | Hotspot dan konten edukasi | 06, 15, 24, 38 | ya | ultracode |
| [PRD-42](prd/5-pengalaman/PRD-42-tur-terpandu.md) | Tur terpandu | 19, 20, 33, 35, 36, 40, 41 |  | high |
| [PRD-43](prd/5-pengalaman/PRD-43-mode-pembimbing.md) | Mode pembimbing untuk manasik kelompok | 42, 46 |  | high |
| [PRD-44](prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md) | Multibahasa dan aksesibilitas | 38, 41 |  | ultracode |
| [PRD-45](prd/5-pengalaman/PRD-45-mode-foto-berbagi.md) | Mode foto dan berbagi | 13, 38 |  | high |

## Fase 6: Bisnis travel

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-46](prd/6-bisnis-travel/PRD-46-api-tenant.md) | API, autentikasi, dan multi-tenant | 01 |  | high |
| [PRD-47](prd/6-bisnis-travel/PRD-47-white-label.md) | Situs bermerek biro | 38, 46 |  | high |
| [PRD-48](prd/6-bisnis-travel/PRD-48-hotel-jarak.md) | Hotel, paket, dan jarak sebenarnya ke Haram | 31, 40, 47 |  | high |
| [PRD-49](prd/6-bisnis-travel/PRD-49-prospek-whatsapp.md) | Prospek WhatsApp dan laporan biro | 47 |  | high |
| [PRD-50](prd/6-bisnis-travel/PRD-50-harga-penagihan.md) | Paket harga dan penagihan | 47 |  | high |

## Fase 7: Rilis

| PRD | Judul | Bergantung pada | MVP | Mode |
|---|---|---|---|---|
| [PRD-51](prd/7-rilis/PRD-51-pwa-luring.md) | PWA dan cache luring | 39, 42, 47 |  | high |
| [PRD-52](prd/7-rilis/PRD-52-cdn-deploy.md) | CDN, deploy, dan lingkungan | 01, 14 | ya | high |
| [PRD-53](prd/7-rilis/PRD-53-keamanan-privasi.md) | Keamanan dan privasi | 46 |  | ultracode |
| [PRD-54](prd/7-rilis/PRD-54-analitik-observabilitas.md) | Analitik dan observabilitas | 38, 52 |  | high |
| [PRD-55](prd/7-rilis/PRD-55-gate-rilis.md) | QA perangkat dan gerbang rilis | 12, 21, 42, 43, 44, 50, 51, 52, 53, 54 |  | ultracode |
| [PRD-56](prd/7-rilis/PRD-56-portofolio-seo.md) | Halaman portofolio, studi kasus, dan SEO | 45, 52 |  | high |
