# PRD-26: Masjid lama: riwaq dan Perluasan Saudi

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-25](../../prd/3-masjidil-haram/PRD-25-mataf.md) |
| Dibutuhkan oleh | [PRD-18](../../prd/2-engine/PRD-18-material-malam.md), [PRD-27](../../prd/3-masjidil-haram/PRD-27-perluasan-abdullah.md), [PRD-28](../../prd/3-masjidil-haram/PRD-28-masaa.md), [PRD-29](../../prd/3-masjidil-haram/PRD-29-menara-gerbang.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Bangunan masjid yang mengelilingi Mataf: riwaq bergaya Utsmani, perluasan Saudi pertama, dan perluasan Raja Fahd.

## Spesifikasi

- Susunan mengikuti tapak OSM/Overture. Interior yang tidak terdokumentasi disusun ulang dari kit dan ditandai **tingkat C**.
- Struktur: basemen (hanya terlihat dari tangga), lantai dasar, lantai satu, atap. Tinggi antar lantai sebagai parameter registri.
- **Riwaq dalam:** deretan lengkungan bergaris dengan kubah kecil di atasnya, menghadap Mataf. Setelah perluasan mataf tata letaknya berubah, jadi cek foto berlisensi terbuka terbaru dan catat tanggal acuannya.
- **Aula dalam:** grid kolom marmer, langit-langit kaset, lampu gantung, kipas, karpet merah atau hijau, rak Al-Qur'an.
- Atap: area salat terbuka dengan tiga kubah perluasan Raja Fahd.
- Visibilitas: pecah menjadi sel dan portal, supaya kamera di Mataf tidak merender aula dalam.
- Kerjakan bertahap dalam tiga PR: (a) cangkang dan riwaq, (b) aula lantai dasar, (c) lantai atas dan atap. MVP cukup sampai (a) ditambah aula sedalam 20 m.

## Keluaran

- `pipeline/landmarks/haram_lama/*.py`, `pipeline/out/landmark/haram-lama/*.glb`
- `docs/acuan/haram-lama.md`: daftar foto acuan, lisensi, dan tanggal

## Kriteria selesai

- [ ] **AC-26.1** Dari pusat Mataf, riwaq membentuk lingkaran visual utuh tanpa celah ke luar.
- [ ] **AC-26.2** Draw call dari `spawn_utama` di bawah 300 di tingkat Sedang.
- [ ] **AC-26.3** Ada jalur terbuka selebar minimal 2 m dari pelataran luar melewati aula ke Mataf, dibuktikan dengan kamera yang menyusurinya.
- [ ] **AC-26.4** Panel info aula menampilkan label "rekonstruksi" untuk elemen tingkat C.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Risiko dan jalan cadangan

- Pekerjaan terbesar di fase ini. Jika melebihi dua sesi tanpa hasil visual, hentikan di (a) dan lanjutkan PRD lain.
