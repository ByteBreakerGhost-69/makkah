# PRD-17: Langit, matahari, bulan, dan waktu Makkah

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md) |
| Dibutuhkan oleh | [PRD-18](../../prd/2-engine/PRD-18-material-malam.md) |
| Mode Claude Code | effort high |

## Tujuan

Cahaya yang benar untuk Makkah pada tanggal dan jam mana pun, dari fajar hingga malam.

## Spesifikasi

- Posisi matahari dan bulan dari `astronomy-engine` untuk `lat_0` dan `lon_0` di `data/kerangka.json`. Zona waktu tetap UTC+3 tanpa jam musim panas.
- Bawaan: waktu Makkah saat ini. Pengguna bisa menggeser jam dan memilih tanggal.
- Langit: hamburan atmosfer analitik, dengan debu sebagai parameter (0-1, bawaan 0,35) yang memengaruhi warna cakrawala dan jarak pandang 8-30 km.
- Langit, bintang, dan eksposur ditulis dengan TSL, bukan GLSL ([keputusan 0002](../../docs/keputusan/0002-renderer.md)).
- Malam: bintang redup karena polusi cahaya, fase bulan yang benar, pencahayaan Haram dari PRD-18.
- Bayangan kaskade mengikuti tabel kualitas PRD-13, distabilkan supaya tidak berkedip saat kamera bergerak.
- Eksposur otomatis dengan rentang terbatas agar marmer putih Mataf tidak terbakar di siang hari.
- Kalender Hijriah ditampilkan dengan `Intl` `islamic-umalqura`. Waktu salat dihitung dengan metode Umm al-Qura dan ditandai "perhitungan", bukan jadwal resmi.

## Keluaran

- `packages/engine/src/sky/{sun,atmosphere,stars,exposure,shadow}.ts`
- `packages/geo/src/waktu.ts`

## Kriteria selesai

- [ ] **AC-17.1** **Uji Rashdul Qiblah:** pada kedua waktu di `data/uji-matahari.json`, tinggi matahari di Ka'bah lebih dari 89,5 derajat dan bayangan vertikal hampir hilang.
- [ ] **AC-17.2** Galat posisi matahari di bawah 0,1 derajat terhadap nilai acuan di berkas yang sama.
- [ ] **AC-17.3** Menggeser jam 24 jam penuh tidak menimbulkan lompatan warna atau bayangan berkedip.
- [ ] **AC-17.4** Bidang uji marmer putih pada pukul 12.00 tidak memiliki lebih dari 2% piksel jenuh putih.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
