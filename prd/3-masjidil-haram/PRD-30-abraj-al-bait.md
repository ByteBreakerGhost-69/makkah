# PRD-30: Abraj Al Bait dan menara jam

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Dibutuhkan oleh | [PRD-31](../../prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) |
| Mode Claude Code | effort high |

## Tujuan

Patokan visual terbesar di Makkah, terlihat dari hampir seluruh kota.

## Spesifikasi

- Tujuh menara. Tinggi: menara jam 601 m; Zamzam 279 m; Hajar 276 m; Maqam, Qibla, Marwah, Safa masing-masing sekitar 232 m.
- Muka jam 43 x 43 m di empat sisi. Lantai tertinggi yang dihuni di sekitar 494 m.
- **Jam berjalan** sesuai waktu Makkah di PRD-17. Jarum dihitung di shader.
- Malam: muka jam hijau-putih menyala, bulan sabit emas di puncak. Garis cahaya ke langit tidak dibuat kecuali ada sumber.
- Podium mal bertingkat dengan lengkungan, menghadap pelataran Haram.
- Fasad prosedural dari PRD-10 bila sudah ada; sebelum itu pakai tekstur modul sementara.
- LOD 3 khusus jarak jauh: siluet di bawah 800 segitiga yang selalu dimuat sejak awal, karena menara ini muncul di hampir semua sudut.
- Interior hotel dan logo operator tidak dibuat.

## Keluaran

- `pipeline/landmarks/abraj.py`, GLB empat LOD, pose uji siang dan malam

## Kriteria selesai

- [ ] **AC-30.1** Tinggi ketujuh menara cocok dengan registri, galat di bawah 1%.
- [ ] **AC-30.2** Jam menunjukkan waktu yang sama dengan waktu dunia, selisih di bawah 1 menit.
- [ ] **AC-30.3** Siluet terlihat dari Arafah bila garis pandang tidak terhalang gunung, dan perpindahan LOD tidak terlihat melompat.
- [ ] **AC-30.4** LOD 0 di bawah 250 ribu segitiga.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
