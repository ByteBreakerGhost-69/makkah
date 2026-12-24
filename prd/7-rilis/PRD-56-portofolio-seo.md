# PRD-56: Halaman portofolio, studi kasus, dan SEO

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-45](../../prd/5-pengalaman/PRD-45-mode-foto-berbagi.md), [PRD-52](../../prd/7-rilis/PRD-52-cdn-deploy.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Mengubah proyek ini menjadi bukti kemampuan yang meyakinkan klien dan perekrut.

## Spesifikasi

- Halaman utama publik: adegan 3D langsung sebagai pembuka, satu kalimat penjelas, dua jalan: "Mulai tur" dan "Untuk biro travel".
- **Studi kasus** `/proses`: masalah, keputusan proyeksi 1:1 (UTM lawan proyeksi lokal), membersihkan gedung dari DEM, streaming kota di HP, akurasi A/B/C, dan apa yang belum sempurna. Pakai angka nyata dari `docs/perf` dan `docs/qa`, bukan klaim.
- Interaktif kecil di studi kasus: penggeser DEM sebelum-sesudah, tampilan kisi LOD, perbandingan tapak Ka'bah persegi lawan sebenarnya.
- Sebutkan terbuka bahwa kode dibuat bersama Claude Code dan apa peran pemilik proyek.
- Halaman landmark statis (satu per tempat) dengan HTML yang bisa dibaca mesin pencari, data terstruktur, dan tautan ke posisi 3D. Isinya dari konten yang sudah ditinjau.
- SEO: judul dan deskripsi per halaman, sitemap, hreflang id/en/ar, OG image. Kata kunci diriset saat pengerjaan, jangan mengarang volume pencarian.
- Video 45 detik hasil harness kamera untuk Instagram dan LinkedIn, dengan label "Rekonstruksi 3D".

## Keluaran

- `apps/web/src/pages/{beranda,proses,biro,tempat/[id]}.tsx`, `scripts/rekam-video.ts`

## Kriteria selesai

- [ ] **AC-56.1** Lighthouse di halaman statis: performa minimal 90, aksesibilitas 100, SEO 100.
- [ ] **AC-56.2** Setiap angka di studi kasus punya tautan ke berkas buktinya.
- [ ] **AC-56.3** Halaman statis tetap berguna tanpa JavaScript.
- [ ] **AC-56.4** Kontak pemilik proyek berfungsi dan tidak ditulis mentah di repo publik (pakai variabel lingkungan).

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
