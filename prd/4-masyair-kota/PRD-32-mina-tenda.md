# PRD-32: Mina dan kota tenda

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Dibutuhkan oleh | [PRD-33](../../prd/4-masyair-kota/PRD-33-jamarat.md), [PRD-34](../../prd/4-masyair-kota/PRD-34-muzdalifah.md) |
| Mode Claude Code | effort high |

## Tujuan

Lembah Mina dengan puluhan ribu tenda putih, dalam skala dan sebaran yang benar.

## Spesifikasi

- Luas kawasan sekitar 16,8 km2, tenda menempati sekitar 2,5 juta m2. Saudipedia menyebut 160.000 tenda, Wikipedia lebih dari 100.000. Jangan menampilkan angka tunggal tanpa menyebut sumber.
- Tenda dibuat instans: modul atap kerucut ganda dari kain putih. Modulnya 6 x 8, 8 x 8 (baku), dan 12 x 8 m. Jumlah tenda yang beredar tidak cocok dengan luasnya, jadi ikuti luas dan modul ([alasan](../../docs/ukuran-konflik.md)).
- Penempatan: poligon blok dari OSM bila ada, diisi grid mengikuti arah blok dan lorong 3 m. Bila tidak ada, blok digambar manual di `data/mina-blok.geojson` dan ditandai tingkat C.
- LOD: 400 segitiga, lalu 40, lalu satu kartu blok bertekstur. Tenda tidak pernah menjadi draw call sendiri-sendiri.
- Masjid Al-Khayf sebagai landmark sedang dari kit.
- Dua keadaan: `musim_haji` (jamaah dan bendera maktab) dan `kosong` (bawaan di luar 8-13 Zulhijah), karena Mina nyata memang kosong hampir sepanjang tahun.
- Satu tenda percontohan bisa dimasuki: kasur lipat, AC, lampu. Berguna untuk pembekalan jamaah. Tingkat C.

## Keluaran

- `pipeline/landmarks/mina/*.py`, `data/mina-blok.geojson`, 4 pose uji

## Kriteria selesai

- [ ] **AC-32.1** Pemandangan udara seluruh Mina di bawah 120 draw call.
- [ ] **AC-32.2** Luas area tenda menyimpang di bawah 10% dari 2,5 juta m2.
- [ ] **AC-32.3** Tidak ada tenda di lereng dengan kemiringan lebih dari 15 derajat atau di atas jalan.
- [ ] **AC-32.4** Pergantian keadaan mengikuti tanggal Hijriah PRD-17.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
