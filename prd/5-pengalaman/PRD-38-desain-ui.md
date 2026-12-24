# PRD-38: Shell UI dan design system

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md), [PRD-06](../../prd/0-fondasi/PRD-06-pedoman-adab.md) |
| Dibutuhkan oleh | [PRD-39](../../prd/5-pengalaman/PRD-39-muat-onboarding.md), [PRD-40](../../prd/5-pengalaman/PRD-40-peta-pencarian.md), [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md), [PRD-44](../../prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md), [PRD-45](../../prd/5-pengalaman/PRD-45-mode-foto-berbagi.md), [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md), [PRD-54](../../prd/7-rilis/PRD-54-analitik-observabilitas.md) |
| Mode Claude Code | effort high |

## Tujuan

Antarmuka yang tenang dan nyaris menghilang, supaya perhatian tertuju pada tempatnya.

## Spesifikasi

- **Arah visual:** batu hangat, marmer, dan malam. Warna dasar dari material kota: arang hangat, gading, tembaga redup. Hindari hijau-emas klise, gradasi mencolok, dan ornamen berlebih.
- Tipografi: satu keluarga sans untuk UI, satu naskh untuk Arab dengan harakat. Ukuran dasar 16 px, angka tabular untuk jarak.
- Token desain (warna, jarak, radius, bayangan, gerak) di `packages/shared/src/tokens.ts` dan CSS variables. Branding biro hanya boleh menimpa token yang diizinkan (PRD-47).
- Komponen: bilah bawah, panel info, lembar bawah untuk HP, tombol bulat, penggeser waktu, pencarian, dialog, toast, tooltip. Semua keadaan: bawaan, fokus, tekan, nonaktif, memuat, kosong, galat.
- UI menutupi maksimal 20% layar HP saat menjelajah. Semua elemen hilang setelah 4 detik diam, kecuali tombol menu dan atribusi.
- Target sentuh minimal 44 px, posisi ibu jari di bawah, dan aman terhadap notch.
- UI React di atas kanvas. Keadaan dibagi lewat zustand dan `EngineBridge`. UI tidak menyentuh objek three.

## Keluaran

- `packages/ui/*`, `apps/web/src/shell/*`, halaman `apps/web/lab/ui`

## Kriteria selesai

- [ ] **AC-38.1** Kontras teks memenuhi WCAG 2.2 AA di atas adegan siang maupun malam.
- [ ] **AC-38.2** Semua komponen bisa dipakai dengan papan ketik dan fokusnya terlihat.
- [ ] **AC-38.3** Tata letak benar di 360x640, 390x844, 768x1024, dan 1440x900, potret maupun lanskap.
- [ ] **AC-38.4** UI tidak menyebabkan render ulang React pada setiap frame.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
