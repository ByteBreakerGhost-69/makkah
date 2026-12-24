# PRD-20: Audio spasial

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-06](../../prd/0-fondasi/PRD-06-pedoman-adab.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md) |
| Dibutuhkan oleh | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md) |
| Mode Claude Code | effort high |

## Tujuan

Suasana suara yang tenang dan hormat, dan tidak pernah mengejutkan pengguna.

## Spesifikasi

- Web Audio dengan `PannerNode` HRTF di desktop dan `equalpower` di HP. Maksimal 12 sumber bersamaan.
- Lapisan: gumam jamaah di Mataf, langkah kaki di marmer, gema ruang dalam, angin di Arafah dan Jabal Nur, suara kota jauh.
- **Suara mati sampai pengguna menyalakannya.** Volume terpisah: suasana, narasi, azan.
- Azan hanya diputar bila pengguna mengaktifkan opsi khusus, tidak dipotong di tengah, dan narasi berhenti selama azan.
- Rekaman wajib berlisensi jelas. Jangan mengambil dari YouTube atau siaran Haramain. Bila azan berlisensi belum ada, fitur ini disembunyikan.
- Tidak ada musik latar di mana pun di dalam dunia.
- Zona gema dari volume sederhana: `terbuka`, `riwaq`, `masaa`, `terowongan`, `gua`.
- Format Opus dengan cadangan AAC untuk Safari lama. Total awal di bawah 1,5 MB, sisanya dimuat per zona.

## Keluaran

- `packages/engine/src/audio/{context,zones,mixer}.ts`, `data/audio.json` (lisensi per berkas)

## Kriteria selesai

- [ ] **AC-20.1** Tidak ada suara sebelum interaksi pengguna.
- [ ] **AC-20.2** Perpindahan zona tidak menghasilkan bunyi klik.
- [ ] **AC-20.3** Setiap berkas audio punya entri lisensi, jika tidak CI gagal.
- [ ] **AC-20.4** Setiap narasi punya teks tertulis.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
