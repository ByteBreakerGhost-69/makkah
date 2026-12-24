# PRD-21: Regresi visual dan profil performa

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md), [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md) |
| Dibutuhkan oleh | [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md), [PRD-39](../../prd/5-pengalaman/PRD-39-muat-onboarding.md), [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Claude Code tidak bisa melihat layar terus-menerus. PRD ini memberinya mata: tangkapan layar tetap dan angka performa yang bisa dibandingkan.

## Spesifikasi

- `data/kamera-uji.json`: daftar pose kamera bernama (awal 12 pose, bertambah di tiap PRD landmark) dengan jam dan kualitas tetap.
- Mode deterministik `?harness=1`: seed tetap, waktu beku, tunggu sampai semua tile yang dibutuhkan dimuat, lalu keluarkan event `harness:ready`.
- `pnpm visual` menangkap semua pose lewat Playwright, membandingkan dengan acuan (ambang 0,3% piksel berbeda), dan menulis galeri HTML sebelum-sesudah-selisih.
- `pnpm visual --pose kaaba-dekat` untuk satu pose saat bekerja.
- `pnpm perf` menjalankan 3 rute (Mataf, Haram ke Mina, udara kota) dan mencatat p50/p95 waktu frame, draw call, segitiga, dan memori ke `docs/perf/riwayat.jsonl`.
- Di CI tanpa GPU, regresi visual memakai renderer perangkat lunak dan hanya mendeteksi kerusakan. Angka FPS hanya sah dari mesin nyata.

## Keluaran

- `packages/harness/*`, `data/kamera-uji.json`, `docs/perf/`

## Kriteria selesai

- [ ] **AC-21.1** Dua kali jalan berturut-turut tanpa perubahan kode menghasilkan 0 selisih di atas ambang.
- [ ] **AC-21.2** Menggeser kotak uji 20 cm dari jarak 15 m terdeteksi sebagai regresi.
- [ ] **AC-21.3** Claude Code bisa membuka PNG hasil dan menilainya tanpa langkah manual.

## Verifikasi

```bash
pnpm visual
pnpm perf --rute mataf
```
