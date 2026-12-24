# PRD-13: Renderer inti dan tingkat kualitas

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), [PRD-03](../../prd/0-fondasi/PRD-03-sistem-koordinat.md) |
| Dibutuhkan oleh | [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md), [PRD-17](../../prd/2-engine/PRD-17-langit-matahari.md), [PRD-18](../../prd/2-engine/PRD-18-material-malam.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md), [PRD-45](../../prd/5-pengalaman/PRD-45-mode-foto-berbagi.md) |
| Mode Claude Code | effort high |

## Tujuan

Inti engine: siklus frame, tingkat kualitas otomatis, dan kontrak dengan UI.

## Spesifikasi

- `createEngine({ canvas, quality, onEvent }): Engine` dengan `start`, `stop`, `dispatch(cmd)`, `dispose`. Tidak ada variabel global.
- Loop memakai `renderer.setAnimationLoop`. Urutan tetap: input, simulasi (langkah tetap 60 Hz), streaming, culling, render, telemetri.
- Renderer: `WebGPURenderer` dengan `reversedDepthBuffer: true`, near 0,1 m, far 30.000 m. `renderer.init()` asinkron. Perangkat tanpa WebGPU memakai jalur cadangan WebGL 2 bawaannya ([keputusan 0002](../../docs/keputusan/0002-renderer.md), [keputusan 0003](../../docs/keputusan/0003-depth.md)).
- Semua shader dan pascaproses ditulis dengan TSL.
- Pakai `FloatingOrigin` dari `packages/geo`. Tanpanya kubus 1 m di tepi cakupan bergetar 0,97 piksel di `WebGPURenderer` ([sistem koordinat](../../docs/sistem-koordinat.md)).
- Ukur FPS di HP acuan sebelum PRD ini ditutup. Spike hanya menguji laptop, dan jalur cadangan di sana sekitar 24-25 ms per frame.
- `WebGPURenderer` menyimpan 1 geometri dan 2 tekstur internal saat adegan kosong. Untuk AC-13.1, periksa nilainya setelah `renderer.dispose()`.
- **Render saat perlu:** bila kamera diam, tidak ada animasi, dan tile selesai dimuat, hentikan render sampai ada perubahan. Ini menghemat baterai HP.
- Empat tingkat kualitas:

| Tingkat | Skala piksel | Bayangan | Pascaproses | Target |
|---|---|---|---|---|
| Rendah | 0,75, maks 1,0 | matahari 1 kaskade 1024 | tidak ada | HP kelas bawah, 30 FPS |
| Sedang | maks 1,25 | 2 kaskade 1024 | FXAA | HP menengah, 30 FPS |
| Tinggi | maks 1,5 | 3 kaskade 2048 | TRAA, GTAO | laptop, 60 FPS |
| Ultra | maks 2,0 | 4 kaskade 2048 | TRAA, GTAO, bloom, godray | desktop GPU, 60 FPS |

- Pemilihan awal dari tolok ukur 1 detik saat layar muat, bukan dari user agent. Setelah itu turunkan satu tingkat bila p95 frame melewati anggaran selama 3 detik. Naik hanya atas pilihan pengguna, agar tidak bolak-balik.
- Tangani `device.lost` dan `webglcontextlost`: bangun ulang sumber daya dan pulihkan posisi kamera.
- Anggaran lengkap ada di `data/anggaran-performa.json`.

## Keluaran

- `packages/engine/src/{engine,loop,quality,bridge,telemetry}.ts`
- `docs/arsitektur-engine.md`

## Kriteria selesai

- [ ] **AC-13.1** `dispose()` mengembalikan jumlah geometri dan tekstur ke 0 pada 20 siklus buat-buang.
- [ ] **AC-13.2** Kehilangan konteks buatan pulih dalam 5 detik tanpa muat ulang halaman.
- [ ] **AC-13.3** Saat diam, engine merender 0 frame per detik (kecuali animasi aktif).
- [ ] **AC-13.4** Bundle engine beserta three di bawah 500 KB gzip.

## Verifikasi

```bash
pnpm --filter engine test
pnpm test:e2e engine-lifecycle
```
