# PRD-06: Pedoman adab dan tinjauan konten

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Dibutuhkan oleh | [PRD-20](../../prd/2-engine/PRD-20-audio-spasial.md), [PRD-23](../../prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md), [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Aturan yang bisa diperiksa supaya tempat suci ditampilkan dengan hormat dan isi keagamaannya benar.

## Spesifikasi

- **Aturan keras:**
  1. Tidak menggambarkan Nabi, sahabat, atau malaikat dalam bentuk apa pun.
  2. Tidak ada skor, lencana, peringkat, atau hadiah untuk tindakan ibadah.
  3. Tidak ada iklan, logo sponsor, atau harga di dalam area Masjidil Haram dan masyair. Branding biro hanya di bingkai UI.
  4. Kamera tidak bisa berdiri atau mendarat di atas Ka'bah. Mode terbang menjaga jarak minimal 30 m di atas Mataf.
  5. Figur jamaah generik, berpakaian sesuai syariat, tanpa wajah yang bisa dikenali.
  6. Tidak ada kalimat yang menyiratkan tur ini menggantikan umrah atau haji.
- **Teks Al-Qur'an dan doa** diambil dari satu sumber terverifikasi, tidak pernah diketik ulang atau dihasilkan AI. Simpan surah, ayat, sumber, dan hash teks. Tampilkan dengan font Arab yang mendukung harakat lengkap.
- **Khilaf fikih:** jelaskan secara netral dan sebut "ikuti pembimbing Anda", jangan memilih mazhab.
- **Keamanan lapangan:** jangan memetakan posisi CCTV, pos keamanan, atau jalur VIP.
- Setiap konten punya status `draf`, `ditinjau`, atau `terbit`. Hanya manusia yang boleh menaikkan ke `ditinjau`, dengan nama peninjau dan tanggal.

## Keluaran

- `docs/adab.md`, `data/zona-terlarang.json`, `packages/content/src/schema.ts`, `scripts/cek-adab.ts`

## Kriteria selesai

- [x] **AC-06.1** Build produksi menolak konten berstatus `draf`.
- [x] **AC-06.2** Hash ayat yang berbeda dari sumber membuat CI gagal.
- [x] **AC-06.3** Volume terlarang untuk kamera tersedia sebagai data tervalidasi. PRD-15 menegakkan dan mengujinya.
- [ ] **AC-06.4** Minimal satu pembimbing ibadah atau ustaz tercatat sebagai peninjau sebelum rilis publik.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Risiko dan jalan cadangan

- Peninjau manusia adalah ketergantungan luar. Cari orangnya sejak fase 1, jangan menunggu fase 5.
