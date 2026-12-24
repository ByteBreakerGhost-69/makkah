# PRD-45: Mode foto dan berbagi

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md) |
| Dibutuhkan oleh | [PRD-56](../../prd/7-rilis/PRD-56-portofolio-seo.md) |
| Mode Claude Code | effort high |

## Tujuan

Setiap pengguna menjadi penyebar produk, dengan gambar yang indah dan tetap sopan.

## Spesifikasi

- Kamera bebas dalam batas adab: FOV 20-90, kedalaman bidang, jam, debu, kerumunan ada atau tidak, dan rasio 9:16, 4:5, 1:1, 16:9.
- Render ulang di luar layar pada 2x resolusi (maks 4K di desktop, 1440p di HP), lalu unduh PNG atau JPEG.
- Label kecil di sudut: "Rekonstruksi 3D" dan nama produk. **Label ini tidak bisa dimatikan**, supaya gambar tidak disebarkan sebagai foto asli.
- Bagikan lewat Web Share API; cadangannya salin tautan. Tautan menyimpan pose, jam, dan bahasa.
- Kartu Open Graph dinamis per tautan: ambil poster kategori lokasi, bukan render langsung di server.
- Untuk biro: logo biro ikut di label bila diakses dari situs biro (PRD-47).
- Tidak ada stiker, filter wajah, atau penempatan swafoto pengguna di dalam Haram.

## Keluaran

- `apps/web/src/features/foto/*`, `packages/engine/src/capture.ts`, `apps/api/src/og.ts`

## Kriteria selesai

- [ ] **AC-45.1** Hasil 4K tanpa garis sambungan ubin dan cocok dengan pratinjau.
- [ ] **AC-45.2** Label rekonstruksi ada di 100% hasil.
- [ ] **AC-45.3** Tautan yang dibagikan ke WhatsApp menampilkan gambar dan judul yang benar.
- [ ] **AC-45.4** Menangkap gambar di HP acuan tidak membuat tab tertutup.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
