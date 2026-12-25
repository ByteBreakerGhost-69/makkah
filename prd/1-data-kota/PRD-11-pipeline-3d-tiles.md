# PRD-11: Pipeline 3D Tiles dan LOD

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md) |
| Dibutuhkan oleh | [PRD-12](../../prd/1-data-kota/PRD-12-qa-akurasi.md), [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md), [PRD-30](../../prd/3-masjidil-haram/PRD-30-abraj-al-bait.md), [PRD-32](../../prd/4-masyair-kota/PRD-32-mina-tenda.md), [PRD-35](../../prd/4-masyair-kota/PRD-35-arafah.md) |
| Mode Claude Code | effort high |

## Tujuan

Mengemas seluruh kota menjadi tileset yang bisa dialirkan, sehingga HP hanya mengunduh yang terlihat.

## Spesifikasi

- Format 3D Tiles 1.1, isi glTF binary, kompresi `EXT_meshopt_compression`, tekstur KTX2 (ETC1S untuk umum, UASTC untuk landmark).
- Empat tileset terpisah: `terrain`, `kota` (ODbL), `jalan`, `landmark`. Pemisahan ini juga mengikuti batas lisensi PRD-04. `terrain` juga ditandai ODbL, karena maskernya memakai tapak Overture ([keputusan 0006](../../docs/keputusan/0006-terrain.md)).
- Penyubdivisian quadtree adaptif. Target isi per tile: 50-300 KB terkompresi, maksimal 60 ribu segitiga.
- LOD bangunan: L0 ekstrusi lengkap; L1 bangunan di bawah 6 m digabung per blok; L2 massa blok; L3 hanya gedung di atas 40 m.
- Metadata per fitur lewat `EXT_mesh_features` dan `EXT_structural_metadata`: `id`, `tipe`, `tinggi`, `height_source`, `akurasi`, `sumber`.
- Setiap tile memakai transform lokal dengan titik pusat di tile, koordinat simpul relatif, supaya presisi terjaga (PRD-03).
- Nama berkas memuat hash isi. `tileset.json` memuat `asset.extras.build`.
- `tileset.json` memuat `asset.extras.sumber` (daftar id dari `data/sumber.json`). Bila ada sumber ODbL di dalamnya, tambahkan `asset.extras.lisensi: "ODbL-1.0"`. `pnpm check:sumber` menolak tileset tanpa keduanya.
- Keluaran boolean Blender harus diurutkan ulang sebelum ekspor. Tanpa itu hash berubah tiap build dan AC-11.4 gagal ([keputusan 0004](../../docs/keputusan/0004-pipeline-landmark.md)).

- Petak terrain dari PRD-07 sudah berupa quadtree GLB dengan `tileset.json`. Yang tersisa kompresi, hash, dan membagi petak tingkat 3 yang mencapai 67 ribu segitiga.

## Keluaran

- `pipeline/tiles/{partition,lod,pack,validate}.py` atau `.ts`
- `pipeline/out/tiles/<tileset>/<hash>/tileset.json`
- `docs/qa/tiles.md`: jumlah tile, ukuran total, dan histogram per tingkat

## Kriteria selesai

- [ ] **AC-11.1** `3d-tiles-validator` melaporkan 0 error untuk keempat tileset.
- [ ] **AC-11.2** Tampilan awal (kamera di Mataf) memuat paling banyak 8 MB.
- [ ] **AC-11.3** Tampilan udara seluruh kota memuat paling banyak 25 MB.
- [ ] **AC-11.4** Build ulang tanpa perubahan data menghasilkan hash yang identik.

## Verifikasi

```bash
pnpm data build tiles
npx 3d-tiles-validator --tilesetFile pipeline/out/tiles/kota/latest/tileset.json
```
