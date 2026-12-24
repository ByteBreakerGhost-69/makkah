# PRD-14: Streaming tile dan anggaran memori

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md) |
| Dibutuhkan oleh | [PRD-16](../../prd/2-engine/PRD-16-tabrakan-navmesh.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md), [PRD-39](../../prd/5-pengalaman/PRD-39-muat-onboarding.md), [PRD-52](../../prd/7-rilis/PRD-52-cdn-deploy.md) |
| Mode Claude Code | effort high |

## Tujuan

Kota terasa menerus tanpa membuat tab HP ditutup sistem karena kehabisan memori.

## Spesifikasi

- Pakai `3d-tiles-renderer` di balik antarmuka `TileSource` milik sendiri, supaya bisa diganti bila spike PRD-02 menuntut.
- Prioritas unduhan: landmark dalam bidang pandang, terrain, kota, jalan. Batalkan permintaan tile yang keluar bidang pandang lebih dari 1 detik.
- Batas cache: HP 300 MB, laptop 700 MB, desktop 1 GB (estimasi byte GPU). Buang dengan LRU, tetapi tile induk yang sedang tampil tidak boleh dibuang.
- Transisi LOD dengan pudar dither 250 ms. Hormati `prefers-reduced-motion`: ganti langsung.
- `TilesFadePlugin` bawaan memakai GLSL dan diabaikan `WebGPURenderer`. Pakai versi TSL dari `spikes/webgpu-tiles/pudar-tsl.js`. Plugin lain yang memakai GLSL (batched, image overlay, point cloud) belum diuji ([keputusan 0002](../../docs/keputusan/0002-renderer.md)).
- Prakiraan arah: saat kamera bergerak lebih dari 20 m/s, muat tile di titik 1,5 detik ke depan.
- Parsing meshopt dan KTX2 di worker. Unggah ke GPU dibatasi 4 ms per frame.
- Jaringan putus: tampilkan tile tingkat kasar yang sudah ada, coba ulang dengan jeda eksponensial, beri tanda kecil di UI. Jangan pernah layar kosong.

## Keluaran

- `packages/engine/src/streaming/{tile-source,scheduler,cache,upload}.ts`
- Overlay debug `?debug=tiles`

## Kriteria selesai

- [ ] **AC-14.1** Terbang dari Haram ke Arafah 60 detik: tidak ada lubang di dunia dan tidak ada frame di atas 100 ms pada HP acuan.
- [ ] **AC-14.2** Memori tidak pernah melewati batas cache lebih dari 10% selama penerbangan itu.
- [ ] **AC-14.3** 10 menit jalan acak tidak menaikkan memori heap lebih dari 5% setelah stabil.
- [ ] **AC-14.4** Koneksi diputus di tengah tur: adegan tetap tampil dan pulih sendiri.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
