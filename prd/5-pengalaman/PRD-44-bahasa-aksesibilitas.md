# PRD-44: Multibahasa dan aksesibilitas

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md), [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Bisa dipakai jamaah lansia, pengguna pembaca layar, dan penutur Indonesia, Inggris, atau Arab.

## Spesifikasi

- Bahasa: Indonesia (sumber), Inggris, Arab. Arab memakai RTL penuh, bukan hanya teks rata kanan. Kunci hilang jatuh ke Indonesia dan tercatat.
- Terjemahan konten keagamaan mengikuti alur tinjauan PRD-06. Terjemahan mesin tidak boleh terbit langsung.
- `pnpm check:adab` hanya mencari kata terlarang di `packages/content/i18n/`. Status tinjauan terjemahan keagamaan ditambahkan di PRD ini ([pedoman adab](../../docs/adab.md)).
- **Mode mudah** (bisa diaktifkan dari menu utama): tombol besar dengan label, teks 20 px, hanya tur dan lompat lokasi, tanpa gerak bebas.
- Anti mabuk gerak: kurangi gerak, vinyet saat bergerak, putar bertahap 30 derajat, kunci cakrawala.
- Pembaca layar: kanvas punya deskripsi lokasi yang diperbarui saat berpindah tempat ("Anda berada di Mataf, menghadap Ka'bah, sekitar 40 meter"). Semua hotspot tersedia sebagai daftar HTML.
- Teks terjemahan narasi dengan latar dan ukuran yang bisa diatur. Informasi tidak pernah disampaikan dengan warna saja.
- Panduan rute ramah kursi roda di Haram sebagai lapisan peta, bertanggal dan bersumber.

## Keluaran

- `packages/content/i18n/{id,en,ar}/*.json`, `apps/web/src/a11y/*`
- `docs/aksesibilitas.md`

## Kriteria selesai

- [ ] **AC-44.1** axe: 0 pelanggaran serius di semua layar.
- [ ] **AC-44.2** Tur bisa diselesaikan penuh dengan papan ketik dan pembaca layar.
- [ ] **AC-44.3** Tangkapan layar RTL di 10 layar utama tanpa tata letak rusak.
- [ ] **AC-44.4** 4 dari 5 penguji lansia menyelesaikan satu tur dalam mode mudah tanpa bantuan.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
