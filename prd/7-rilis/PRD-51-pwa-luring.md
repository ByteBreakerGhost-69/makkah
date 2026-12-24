# PRD-51: PWA dan cache luring

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-39](../../prd/5-pengalaman/PRD-39-muat-onboarding.md), [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md), [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Tur tetap berjalan di aula manasik dengan Wi-Fi buruk, dan bisa dipasang di layar utama HP.

## Spesifikasi

- Service worker: shell aplikasi precache; tile berhash immutable dengan `cache-first`; konten `stale-while-revalidate`; API `network-only`.
- **Unduhan per area:** "Masjidil Haram" (target maks 60 MB), "Mina dan Jamarat" (40 MB), "Arafah dan Muzdalifah" (40 MB). Tampilkan ukuran sebelum mengunduh, bisa dijeda dan dihapus.
- Periksa `navigator.storage.estimate()` dan minta `persist()`. Beri tahu jujur bahwa sistem HP bisa menghapus cache, terutama di iOS.
- Pembaruan: versi baru dipasang di latar, lalu ditawarkan. Tidak pernah memuat ulang di tengah tur atau sesi pembimbing.
- Manifest per biro: nama, ikon, dan warna mengikuti PRD-47.
- Ukuran total cache dibatasi, tile lama dibuang lebih dulu, tetapi area yang diunduh sengaja tidak ikut dibuang.

## Keluaran

- `apps/web/src/sw/*`, `apps/web/src/features/unduhan/*`, `pipeline/tiles/area-manifest.ts`

## Kriteria selesai

- [ ] **AC-51.1** Mode pesawat setelah mengunduh "Masjidil Haram": tur pertama berjalan penuh.
- [ ] **AC-51.2** Setelah deploy baru, tidak ada pengguna yang mendapat campuran shell lama dan tile baru yang tidak cocok.
- [ ] **AC-51.3** Kuota penuh ditangani dengan pesan, bukan layar rusak.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
