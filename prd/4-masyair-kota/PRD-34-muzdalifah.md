# PRD-34: Muzdalifah dan Masy'aril Haram

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-32](../../prd/4-masyair-kota/PRD-32-mina-tenda.md) |
| Dibutuhkan oleh | [PRD-37](../../prd/4-masyair-kota/PRD-37-koridor-transportasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Dataran terbuka tempat bermalam, yang kekuatannya justru pada langit malam dan keluasan.

## Spesifikasi

- Luas sekitar 9,63 km2, di antara Mina dan Arafah.
- Masjid Masy'aril Haram: sekitar 90 x 56 m dengan dua menara setinggi sekitar 32 m. Disusun dari kit.
- Permukaan: hamparan aspal dan pasir terbuka, tiang lampu tinggi, blok toilet, papan batas kawasan, penunjuk arah.
- Papan batas Muzdalifah penting secara ibadah. Tampilkan garis batas dari sumber yang disebut, dan tulis "perkiraan, ikuti papan di lokasi".
- Batu kerikil di tanah sebagai detail instans dekat kamera (radius 6 m), dengan ukuran sebiji kacang.
- Suasana bawaan: malam, bintang lebih terlihat daripada di kota, angin pelan.
- Lembah Muhassir ditandai sebagai peralihan Muzdalifah dan Mina.

## Keluaran

- `pipeline/landmarks/muzdalifah.py`, `data/batas-masyair.geojson`, 3 pose uji

## Kriteria selesai

- [ ] **AC-34.1** Dimensi masjid dan menara cocok dengan registri, galat di bawah 2%.
- [ ] **AC-34.2** Garis batas punya sumber dan catatan akurasi yang tampil di UI.
- [ ] **AC-34.3** Adegan malam memenuhi target FPS tingkat Rendah.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
