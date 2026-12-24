# PRD-53: Keamanan dan privasi

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-46](../../prd/6-bisnis-travel/PRD-46-api-tenant.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Melindungi data prospek dan biro, dan memenuhi UU Pelindungan Data Pribadi Indonesia (UU 27/2022).

## Spesifikasi

- Model ancaman singkat: kebocoran antar tenant, pengambilalihan domain, penyalahgunaan sematan, penebakan kode sesi, SVG logo berisi skrip, penyalahgunaan formulir, pencurian kunci.
- Kontrol: CSP ketat tanpa `unsafe-inline`, HSTS, `frame-ancestors` per tenant, unggahan logo diproses ulang menjadi raster, pembatasan laju per IP dan tenant, CAPTCHA ringan hanya pada formulir yang diserang.
- Data yang dikumpulkan didaftar di `docs/data-pribadi.md`: jenis, tujuan, dasar, lama simpan, dan siapa yang bisa melihat. Tidak ada data di luar daftar itu.
- Lokasi GPS pengguna tidak diminta. Alamat IP tidak disimpan utuh di analitik.
- Hak pengguna: lihat, perbaiki, hapus. Prosedur insiden dan pemberitahuan tertulis.
- Pemindaian dependensi dan rahasia di CI. Kunci berbeda untuk tiap lingkungan.
- Audit paralel sebelum rilis: satu subagen per kategori ancaman mencoba membobol lingkungan staging milik sendiri, temuan diverifikasi ulang sebelum dilaporkan.

## Keluaran

- `docs/{ancaman,data-pribadi,insiden}.md`, `apps/web/src/pages/privasi.tsx`, middleware header

## Kriteria selesai

- [ ] **AC-53.1** 0 temuan tinggi atau kritis yang terbuka saat rilis.
- [ ] **AC-53.2** Pemeriksaan header keamanan lulus di semua lingkungan publik.
- [ ] **AC-53.3** Berkas SVG berisi skrip tidak pernah tersaji sebagai SVG.
- [ ] **AC-53.4** Permintaan hapus menghilangkan data dari basis data dan ekspor, dan dari cadangan sesuai jadwal yang tertulis.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Di luar lingkup

- Kepastian kepatuhan hukum. Dokumen ini perlu dibaca ahli hukum sebelum kontrak besar.
