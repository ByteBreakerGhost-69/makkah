# 0002: Renderer v1 memakai WebGPURenderer

| | |
|---|---|
| Status | diterima |
| Tanggal | 2026-12-24 |
| Asal | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), asumsi 1 |
| Berdampak ke | PRD-13, PRD-14, PRD-17, PRD-18 |

## Hasil

**Asumsi 1: LULUS, dengan satu perbaikan kecil.** `3d-tiles-renderer` 0.5.5 memuat, menggambar, dan membuang tile di atas `WebGPURenderer` three 0.188. Yang gagal hanya plugin pudar LOD. Penggantinya sudah dibuat, sekitar 25 baris, jauh di bawah batas satu hari kerja.

## Keputusan

- Engine memakai `WebGPURenderer` dengan `reversedDepthBuffer: true` (lihat [0003](0003-depth.md)).
- Perangkat tanpa WebGPU otomatis memakai jalur cadangan WebGL 2 milik renderer yang sama. Tidak ada jalur `WebGLRenderer` terpisah.
- **Semua shader ditulis dengan TSL.** `onBeforeCompile`, `ShaderMaterial`, dan GLSL mentah tidak dipakai, karena diabaikan atau tidak didukung `WebGPURenderer`. Ini juga berlaku untuk shader di PRD-23, 25, dan 30.

## Angka

Perangkat: laptop, Intel N355 dengan GPU terintegrasi, Windows 11, Edge 159, 1920 x 1080, MSAA. Adegan: tileset buatan 341 tile, sekitar 134 draw call dan 320 ribu segitiga di layar.

### Waktu per frame

Median dan p95 dalam milidetik, dua putaran dengan urutan dibalik. Vsync dimatikan dan GPU ditunggu tiap 10 frame.

| Jalur | Putaran 1 | Putaran 2 | FPS dari median | 1 m dari 5 km |
|---|---|---|---|---|
| **WebGPU, kedalaman terbalik** | 16,2 / 23,8 | 14,8 / 21,1 | 62-68 | benar |
| WebGL, kedalaman logaritmik | 18,7 / 23,6 | 23,6 / 29,2 | 42-54 | benar |
| WebGL, terbalik ke target float | 23,6 / 26,6 | 25,1 / 31,2 | 40-42 | benar |
| Cadangan WebGL 2, terbalik | 24,3 / 31,4 | 25,4 / 28,6 | 39-41 | benar |
| WebGL biasa | 8,2 / 11,2 | 10,4 / 12,1 | 96-123 | **rusak** |

`WebGLRenderer` biasa paling cepat, tetapi tidak bisa menampilkan kota 30 km dengan benar. Di antara jalur yang benar, WebGPU tercepat.

### Memori

Kamera berpindah ke 16 titik per siklus dengan cache kecil, sehingga tile terus dimuat dan dibuang. Jumlah geometri di `renderer.info.memory`:

| Jalur | Tile dimuat | Awal | Tiap akhir siklus | Setelah semua dibuang |
|---|---|---|---|---|
| WebGPU | 824 | 1 | 28, 28, 28 | 1 |
| WebGL | 824 | 0 | 27, 27, 27 | 0 |
| Cadangan WebGL 2 | 278 | 1 | 28 | 1 |

Selisih geometri 0% di ketiganya. Heap JS stabil: naik 0,5 MB dari siklus pertama ke ketiga di WebGPU. Satu tekstur tersisa di setiap jalur dan tidak bertambah antar siklus. Asalnya belum ditelusuri.

### Gambar, muatan, dan bundle

- Selisih gambar WebGL dan WebGPU: 1,1% piksel berbeda lebih dari 16 tingkat dari 255.
- Muat 237 tile dari server lokal: WebGPU 7,2 detik, WebGL 10,3 detik, cadangan WebGL 2 17,3 detik. Satu kali ukur, jadi anggap kasar.
- Bundle (three, tiles, GLTFLoader, KTX2Loader, pudar): WebGPU 301 KB gzip, WebGL 213 KB. Batasnya 500 KB.

![Kiri WebGL, kanan WebGPU](gambar/0002-tile.jpg)

### Pudar LOD

Persentase layar yang menampilkan latar. Angka yang sama berarti efek yang sama.

| Keadaan | WebGL, plugin asli | WebGPU, plugin asli | WebGPU, TSL | Cadangan, TSL |
|---|---|---|---|---|
| Pudar dikunci 40% | 71,9 | **25,1** (diabaikan) | 71,9 | 71,9 |
| Selesai | 25,1 | 25,1 | 25,1 | 25,1 |

Kodenya ada di `spikes/webgpu-tiles/pudar-tsl.js`. Ia memakai anggota privat `_fadeMaterialManager`, jadi periksa lagi setiap kali versi `3d-tiles-renderer` dinaikkan.

## Belum diuji

| Perangkat | Status |
|---|---|
| Safari iOS | belum diuji |
| Chrome Android kelas menengah | belum diuji |
| Chrome desktop | belum diuji; Edge memakai mesin Chromium yang sama |

HP harus diukur sebelum PRD-13 ditutup. WebGPU butuh HTTPS di HP, jadi uji lewat deploy PRD-52, bukan alamat LAN. **Tinjau ulang keputusan ini** bila jalur cadangan tidak mencapai 30 FPS di HP acuan.

Tekstur KTX2, isi meshopt, bayangan, dan pascaproses juga belum diuji di WebGPU.

## Pilihan yang ditolak

- **`WebGLRenderer` dengan kedalaman logaritmik.** Lebih lambat di mesin uji, dan efek berat PRD-13 tetap harus ditulis dua kali bila nanti pindah.
- **Memelihara dua renderer.** Setiap material dan efek harus dibuat dan diuji dua kali.
