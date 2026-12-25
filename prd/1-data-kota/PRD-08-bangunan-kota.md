# PRD-08: Bangunan kota dari Overture dan OSM

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-03](../../prd/0-fondasi/PRD-03-sistem-koordinat.md), [PRD-04](../../prd/0-fondasi/PRD-04-registri-data-lisensi.md), [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md) |
| Dibutuhkan oleh | [PRD-09](../../prd/1-data-kota/PRD-09-jalan-terowongan.md), [PRD-10](../../prd/1-data-kota/PRD-10-fasad-prosedural.md), [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md) |
| Mode Claude Code | effort high |

## Tujuan

Massa bangunan seluruh Makkah di posisi dan ukuran tapak yang benar.

## Spesifikasi

- Pakai `extract.py` dari PRD-07: kueri Overture Buildings dengan DuckDB langsung ke Parquet memakai kotak cakupan. Catat nomor rilis Overture di `data/sumber.json`.
- Tema `building_part` diutamakan bila ada. Gedung yang punya bagian tidak diekstrusi dua kali.
- **Tinggi, berurutan:** `height`; lalu `num_floors x 3,2 m`; lalu perkiraan dari kelas, luas tapak, dan median 8 tetangga terdekat. Simpan `height_source` = `data`, `lantai`, atau `taksiran`. Tinggi taksiran bertingkat akurasi C.
- Label gedung mengambil tingkat terendah antara tapak dan tinggi, jadi gedung dengan tinggi taksiran berlabel C ([keputusan 0001](../../docs/keputusan/0001-arti-satu-banding-satu.md)).
- Tapak dirapikan: hapus yang di bawah 12 m2, perbaiki poligon tidak sah, sederhanakan 0,3 m, luruskan sudut yang menyimpang kurang dari 8 derajat dari siku.
- Alas bangunan memakai elevasi **terendah** di bawah tapak dikurangi 0,5 m, sedangkan atap datar dihitung dari elevasi median. Ini mencegah gedung melayang di lereng.
- Buang bangunan yang ditangani manual lewat `data/pengganti-landmark.geojson` (Haram, Abraj, Jamarat, Namirah, dan lain-lain).
- Mina: tapak tenda dibuang dan ditangani PRD-32.

- Hanya 166 dari 181.613 bangunan di Overture yang punya `height` atau `num_floors`, jadi langkah taksiran menentukan hampir seluruh kota ([keputusan 0006](../../docs/keputusan/0006-terrain.md)).

## Keluaran

- `pipeline/buildings/{height,clean,extrude}.py`
- `pipeline/out/bangunan.parquet` (ODbL), `docs/qa/bangunan.md` berisi histogram tinggi dan persentase tiap `height_source`

## Kriteria selesai

- [ ] **AC-08.1** 0 poligon tidak sah di keluaran.
- [ ] **AC-08.2** Tidak ada gedung melayang: sampel 500 gedung di lereng, semuanya menyentuh atau menembus terrain.
- [ ] **AC-08.3** Laporan menyebut jujur berapa persen gedung bertinggi taksiran.
- [ ] **AC-08.4** Tidak ada bangunan umum yang tumpang tindih dengan tapak landmark.

## Verifikasi

```bash
uv run --directory pipeline python -m buildings.build
uv run --directory pipeline pytest tests/test_buildings.py
```

## Risiko dan jalan cadangan

- Data dekat Haram cepat usang karena pembangunan. Beri tanggal data di UI ("data per bulan-tahun").
