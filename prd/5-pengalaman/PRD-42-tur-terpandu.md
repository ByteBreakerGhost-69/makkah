# PRD-42: Tur terpandu

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-19](../../prd/2-engine/PRD-19-kerumunan-jamaah.md), [PRD-20](../../prd/2-engine/PRD-20-audio-spasial.md), [PRD-33](../../prd/4-masyair-kota/PRD-33-jamarat.md), [PRD-35](../../prd/4-masyair-kota/PRD-35-arafah.md), [PRD-36](../../prd/4-masyair-kota/PRD-36-situs-sejarah.md), [PRD-40](../../prd/5-pengalaman/PRD-40-peta-pencarian.md), [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md) |
| Dibutuhkan oleh | [PRD-43](../../prd/5-pengalaman/PRD-43-mode-pembimbing.md), [PRD-51](../../prd/7-rilis/PRD-51-pwa-luring.md), [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Pengalaman berurutan bagi pengguna yang tidak ingin menjelajah sendiri.

## Spesifikasi

- Format tur `tur/*.json`: daftar perhentian dengan pose kamera, durasi, narasi, hotspot terkait, jam, skenario kerumunan, dan jenis lintasan.
- Lima tur v1: **Pertama kali di Masjidil Haram** (6 menit), **Mengenal urutan umrah** (9 menit), **Perjalanan haji dari Mina ke Haram** (12 menit), **Ziarah kota Makkah** (10 menit), **Makkah di malam hari** (4 menit, tanpa narasi).
- Lintasan kamera Catmull-Rom sadar tabrakan, percepatan halus, kecepatan putar maksimal 25 derajat per detik supaya tidak pusing.
- Pengguna bisa menoleh bebas, menjeda, melompat, atau keluar kapan saja lalu melanjutkan.
- Narasi: rekaman manusia lebih utama. Suara sintetis boleh untuk narasi biasa dan diberi label, tetapi **tidak untuk ayat dan doa**.
- Teks terjemahan selalu tersedia dan ukurannya bisa diubah.
- Tur urutan umrah menjelaskan, tidak menguji. Penutupnya mengarahkan ke pembimbing ibadah.
- Tile perhentian berikutnya dimuat sebelum tiba.

## Keluaran

- `packages/engine/src/tour/*`, `apps/web/src/features/tour/*`, `packages/content/tur/*.json`
- Editor sederhana `apps/web/lab/tur` untuk merekam pose

## Kriteria selesai

- [ ] **AC-42.1** Kelima tur berjalan dari awal sampai akhir tanpa campur tangan dan tanpa menembus dinding.
- [ ] **AC-42.2** Setelah menjeda lalu menjelajah, "lanjutkan" kembali ke detik yang sama.
- [ ] **AC-42.3** Tidak ada perhentian yang menunggu tile lebih dari 1 detik di 4G.
- [ ] **AC-42.4** Naskah semua tur berstatus `ditinjau`.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
