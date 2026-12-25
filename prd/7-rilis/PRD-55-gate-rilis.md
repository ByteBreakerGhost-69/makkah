# PRD-55: QA perangkat dan gerbang rilis

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-12](../../prd/1-data-kota/PRD-12-qa-akurasi.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md), [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md), [PRD-43](../../prd/5-pengalaman/PRD-43-mode-pembimbing.md), [PRD-44](../../prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md), [PRD-50](../../prd/6-bisnis-travel/PRD-50-harga-penagihan.md), [PRD-51](../../prd/7-rilis/PRD-51-pwa-luring.md), [PRD-52](../../prd/7-rilis/PRD-52-cdn-deploy.md), [PRD-53](../../prd/7-rilis/PRD-53-keamanan-privasi.md), [PRD-54](../../prd/7-rilis/PRD-54-analitik-observabilitas.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Satu daftar periksa yang memutuskan "boleh rilis" berdasarkan bukti, bukan perasaan.

## Spesifikasi

- Matriks perangkat minimal: Android menengah (RAM 6 GB), Android bawah (RAM 4 GB), iPhone 3-4 tahun, iPad, laptop GPU terintegrasi, desktop GPU. Browser: Chrome, Safari, Firefox, Samsung Internet, dan browser dalam aplikasi WhatsApp serta Instagram.
- **Browser dalam aplikasi itu wajib diuji**, karena tautan biro akan paling sering dibuka dari sana.
- Skenario: 10 menit jelajah, satu tur penuh, putar layar, pindah aplikasi lalu kembali, telepon masuk, jaringan putus, baterai hemat, memori rendah.
- Panas: 15 menit di HP menengah tanpa penurunan FPS lebih dari 30%.
- `pnpm gate` mengumpulkan: check, tes, e2e, visual, perf, akurasi, tiles validator, lisensi, adab, konten, axe, dan header. Keluarannya satu tabel lulus atau gagal.
- Build yang dirilis memakai `pnpm build:produksi`, yang menolak konten draf dan rilis tanpa peninjau ([pedoman adab](../../docs/adab.md)).
- Uji pengguna: 8 orang (3 calon jamaah lansia, 3 umum, 2 staf biro). Catat di mana mereka berhenti, jangan membantu.
- Temuan diberi tingkat: S1 memblokir rilis, S2 maksimal 3 terbuka dengan jalan memutar, S3 masuk daftar tunda.

## Keluaran

- `scripts/gate.ts`, `docs/qa/{matriks,uji-pengguna,rilis-<versi>}.md`

## Kriteria selesai

- [ ] **AC-55.1** `pnpm gate` hijau pada commit yang dirilis.
- [ ] **AC-55.2** Setiap sel matriks berisi hasil nyata, atau "belum diuji" dengan alasan.
- [ ] **AC-55.3** 0 temuan S1 terbuka.
- [ ] **AC-55.4** Peninjau adab dan pemilik proyek menandatangani `rilis-<versi>.md`.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
