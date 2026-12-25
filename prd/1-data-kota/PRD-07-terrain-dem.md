# PRD-07: Terrain kota dari Copernicus DEM

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-03](../../prd/0-fondasi/PRD-03-sistem-koordinat.md), [PRD-04](../../prd/0-fondasi/PRD-04-registri-data-lisensi.md) |
| Dibutuhkan oleh | [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md), [PRD-09](../../prd/1-data-kota/PRD-09-jalan-terowongan.md), [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-32](../../prd/4-masyair-kota/PRD-32-mina-tenda.md), [PRD-35](../../prd/4-masyair-kota/PRD-35-arafah.md), [PRD-36](../../prd/4-masyair-kota/PRD-36-situs-sejarah.md) |
| Mode Claude Code | effort high |

## Tujuan

Permukaan tanah Makkah yang benar secara skala: lembah Ibrahim, Jabal Abu Qubais, Jabal Nur, lembah Mina, dan dataran Arafah.

## Spesifikasi

- Sumber: GLO-30, resolusi sekitar 30 m. Cakupan melintasi bujur 40, jadi perlu **dua petak**: N21 E039 dan N21 E040.
- **GLO-30 adalah model permukaan (DSM), bukan tanah telanjang.** Gedung ikut terekam. Tanpa koreksi, menara jam menjadi "bukit". Langkah koreksi:
  1. Ekstrak tapak Overture di PRD ini (`pipeline/buildings/extract.py`, dipakai ulang PRD-08). Buat masker dari tapak yang diperlebar 45 m dan masker manual kawasan Haram.
  2. Kosongkan sel di bawah masker, lalu isi dengan interpolasi dari tepi (thin plate spline atau IDW).
  3. Haluskan hanya area terisi, sigma 1 sel. Gunung tidak boleh ikut halus.
  4. Interpolasi dari tepi saja gagal di kota padat, jadi ditambah pegangan lunak dan batas atas-bawah ([keputusan 0006](../../docs/keputusan/0006-terrain.md)).
- Kawasan Haram diratakan manual ke elevasi pelataran, dengan titik kontrol di `data/titik-elevasi.geojson`. Tandai titik ini tingkat C sampai ada sumber.
- `MATAF_ELEVATION_M` diisi di `data/kerangka.json` (`mataf_elevasi_m`, `mataf_elevasi_status`, `mataf_elevasi_sumber`), bukan di kode ([sistem koordinat](../../docs/sistem-koordinat.md)).
- Mesh: quadtree 6 tingkat, galat geometrik 0,5 m di tingkat terhalus dalam radius 1,5 km dari Haram dan masyair, 4 m di pinggiran. Tambahkan rok 20 m di tepi petak untuk menutup celah.
- Detail di bawah 30 m memakai noise prosedural berbasis kemiringan (batuan di lereng, pasir di lembah), amplitudo maksimal 1,5 m, dan nol di jalan serta tapak gedung.

## Keluaran

- `pipeline/terrain/{fetch,mask,fill,mesh}.py`, `pipeline/buildings/extract.py`
- `pipeline/out/dem_koreksi.tif`, `pipeline/out/terrain/*.glb`
- `docs/qa/terrain.html`: perbandingan sebelum dan sesudah koreksi

## Kriteria selesai

- [x] **AC-07.1** Di luar masker, selisih tinggi terhadap DEM asli di bawah 0,5 m RMSE.
- [x] **AC-07.2** Di dalam radius 400 m dari Ka'bah tidak ada tonjolan lebih dari 3 m yang berasal dari gedung.
- [x] **AC-07.3** Tidak ada celah terlihat antar petak pada 20 sudut kamera uji.
- [x] **AC-07.4** `MATAF_ELEVATION_M` terisi dan sumbernya tercatat.

## Verifikasi

```bash
uv run --directory pipeline python -m terrain.build --bbox makkah
uv run --directory pipeline pytest tests/test_terrain.py
```
