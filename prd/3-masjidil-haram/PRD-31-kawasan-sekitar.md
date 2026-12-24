# PRD-31: Kawasan sekitar Haram

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-10](../../prd/1-data-kota/PRD-10-fasad-prosedural.md), [PRD-16](../../prd/2-engine/PRD-16-tabrakan-navmesh.md), [PRD-30](../../prd/3-masjidil-haram/PRD-30-abraj-al-bait.md) |
| Dibutuhkan oleh | [PRD-48](../../prd/6-bisnis-travel/PRD-48-hotel-jarak.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Lingkungan tempat jamaah menginap dan berjalan setiap hari, yang paling menarik bagi biro travel.

## Spesifikasi

- Radius 1,5 km dari Ka'bah, dibagi 6 kawasan: Ajyad, Misfalah, Jabal Omar, Syubaikah, Hafayer, dan Syib Amir/Gazza.
- Untuk tiap kawasan: periksa kelengkapan tapak, naikkan 10-20 gedung paling menonjol ke detail sedang (massa bertingkat, podium, mahkota), dan perbaiki tinggi dengan sumber terbuka.
- Hotel ditandai sebagai titik data (`hotel.json`: nama, posisi pintu masuk, sumber), bukan papan merek di model. Nama tampil di UI saja.
- Jalan utama pejalan kaki (Ibrahim Al Khalil, Ajyad, Umm Al Qura) diberi trotoar, toko, peneduh, dan lampu.
- Terowongan pejalan kaki menuju Haram dari PRD-09 dihubungkan ke navmesh.
- Kawasan yang sedang dibangun ditandai "berubah cepat" beserta tanggal data.
- Cocok dikerjakan paralel: satu subagen per kawasan, dengan keluaran di folder terpisah dan aturan gaya yang sama.

## Keluaran

- `pipeline/districts/<kawasan>/`, `data/hotel.json`, 12 pose uji

## Kriteria selesai

- [ ] **AC-31.1** Minimal 60 hotel punya posisi pintu masuk bersumber.
- [ ] **AC-31.2** Pejalan bisa berjalan dari setiap kawasan sampai pelataran Haram tanpa terhenti.
- [ ] **AC-31.3** Gaya enam kawasan seragam menurut pemeriksaan galeri berdampingan.
- [ ] **AC-31.4** FPS di jalan tersibuk memenuhi target tiap tingkat kualitas.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
