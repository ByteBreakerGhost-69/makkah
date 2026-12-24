# PRD-40: Peta mini, pencarian, dan teleport

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md) |
| Dibutuhkan oleh | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md), [PRD-48](../../prd/6-bisnis-travel/PRD-48-hotel-jarak.md) |
| Mode Claude Code | effort high |

## Tujuan

Pengguna selalu tahu sedang di mana dan bisa pindah ke tempat mana pun dalam dua ketukan.

## Spesifikasi

- Peta mini 2D dari data vektor sendiri (PMTiles dari hasil PRD-08 dan 09), bukan layanan peta luar. Tersedia luring.
- Menampilkan posisi, arah pandang, landmark, dan arah Ka'bah. Bisa dibesarkan menjadi peta penuh.
- Pencarian lokal di klien: landmark, gerbang, hotel, situs, kawasan. Toleran terhadap variasi ejaan Indonesia, Arab, dan Latin ("sofa/safa", "ka'bah/kabah/kaaba", "muzdalifa").
- Hasil menampilkan jarak dari posisi saat ini dan dari Ka'bah.
- Teleport memakai transisi PRD-15. Di dalam 300 m, tawarkan berjalan kaki dengan garis rute.
- Pemilih lantai muncul otomatis di Haram dan Jamarat.
- Alat ukur: ketuk dua titik untuk mendapat jarak lurus dan jarak jalan kaki.

## Keluaran

- `packages/ui/src/map/*`, `packages/content/src/search-index.ts`, `pipeline/minimap/build.py`

## Kriteria selesai

- [ ] **AC-40.1** 40 kueri uji beserta salah ketiknya menemukan hasil benar di tiga teratas (minimal 38 dari 40).
- [ ] **AC-40.2** Hasil muncul di bawah 50 ms per ketikan di HP acuan.
- [ ] **AC-40.3** Posisi di peta mini cocok dengan dunia 3D, galat di bawah 1 m.
- [ ] **AC-40.4** Indeks dan peta mini bersama-sama di bawah 1,2 MB untuk muatan awal.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
