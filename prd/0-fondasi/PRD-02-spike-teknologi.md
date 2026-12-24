# PRD-02: Spike: WebGPU, 3D Tiles, dan Blender headless

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Dibutuhkan oleh | [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Mode Claude Code | effort high |

## Tujuan

Membuktikan tiga asumsi paling berisiko sebelum puluhan PRD bergantung padanya. Hasilnya keputusan tertulis dengan angka, bukan kode produksi.

## Spesifikasi

- **Asumsi 1, 3D Tiles berjalan di atas `WebGPURenderer`.** Dokumentasi dan kode sumber `3d-tiles-renderer` 0.5.5 untuk three.js tidak menyebut WebGPU sama sekali, jadi ini wajib diuji. Muat tileset kecil dengan `WebGPURenderer` dan `WebGLRenderer`, bandingkan gambar, cek kebocoran memori setelah 200 tile dimuat dan dibuang.
- **Asumsi 2, presisi kedalaman 0,1 m sampai 30 km.** `WebGPURenderer` three 0.188 menerima opsi `reversedDepthBuffer` dan `logarithmicDepthBuffer`. Uji z-fighting pada dua bidang berjarak 2 cm dilihat dari 50 m, dan 1 m dilihat dari 5 km.
- **Asumsi 3, Blender headless (`bpy`) bisa membuat landmark parametrik.** Buat satu lengkungan masjid dengan boolean dan ekspor ke GLB yang lolos glTF Validator.
- Uji di minimal: Chrome desktop, Safari iOS, dan Chrome Android kelas menengah. Perangkat yang tidak tersedia ditulis "belum diuji", jangan ditebak.
- **Aturan keputusan:** jika asumsi 1 gagal dan perbaikannya lebih dari satu hari kerja, pakai `WebGLRenderer` untuk v1 dan catat dampaknya ke PRD-13, 17, 18.

## Keluaran

- `spikes/webgpu-tiles/`, `spikes/depth/`, `spikes/bpy-arch/`
- `docs/keputusan/0002-renderer.md`, `0003-depth.md`, `0004-pipeline-landmark.md`, masing-masing berisi tabel angka dan keputusan

## Kriteria selesai

- [ ] **AC-02.1** Setiap asumsi berstatus LULUS atau GAGAL disertai angka FPS, memori, dan tangkapan layar.
- [ ] **AC-02.2** `renderer.info.memory.geometries` kembali ke nilai awal (selisih maksimal 5%) setelah semua tile dibuang.
- [ ] **AC-02.3** PRD yang terdampak keputusan diperbarui dalam commit yang sama.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Risiko dan jalan cadangan

- Bila perangkat fisik tidak ada, pakai layanan uji perangkat atau minta pemilik proyek membuka URL uji di HP-nya. Emulator tidak sah sebagai bukti performa GPU.
