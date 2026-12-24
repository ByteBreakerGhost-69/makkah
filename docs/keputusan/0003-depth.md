# 0003: Kedalaman terbalik, near 0,1 m sampai far 30 km

| | |
|---|---|
| Status | diterima |
| Tanggal | 2026-12-24 |
| Asal | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), asumsi 2 |
| Berdampak ke | PRD-13 |

## Hasil

**Asumsi 2: LULUS** dengan `reversedDepthBuffer`. Kedalaman biasa GAGAL di kedua renderer.

## Keputusan

`WebGPURenderer` dibuat dengan `reversedDepthBuffer: true`. Satu kamera memakai near 0,1 m dan far 30.000 m, tanpa membagi adegan menjadi lapisan dekat dan jauh.

## Angka

Dua bidang sejajar, merah di belakang hijau. Tabel berisi persentase piksel merah yang menembus. Nol berarti tidak ada z-fighting. Diambil nilai terburuk dari 8 jarak, 2 urutan gambar, serta kemiringan 0 dan 60 derajat.

| Jalur | 2 cm dari 50 m | 1 m dari 5 km | 1 m dari 20 km |
|---|---|---|---|
| WebGPU biasa | 0 | 100 | 100 |
| WebGPU logaritmik | 0 | 0 | 0 |
| **WebGPU terbalik** | **0** | **0** | **0** |
| Cadangan WebGL 2, terbalik | 0 | 0 | 0 |
| WebGL biasa | 0 | 100 | 100 |
| WebGL logaritmik | 0 | 0 | 0 |
| WebGL terbalik, langsung ke kanvas | 0 | 100 | 100 |
| WebGL terbalik, target float 32 bit | 0 | 0 | 0 |

![Kiri kedalaman biasa, kanan terbalik](gambar/0003-kedalaman.jpg)

Logaritmik juga benar tetapi mahal: di WebGPU 45 ms per frame, lawan 16-18 ms untuk terbalik pada pengukuran yang sama.

## Jebakan

- Di `WebGLRenderer`, `reversedDepthBuffer` aktif tanpa peringatan tetapi tidak menolong bila menggambar langsung ke kanvas, karena kanvas tidak memakai kedalaman float.
- Tes z-fighting yang hanya memakai satu urutan gambar bisa lulus palsu. Versi pertama tes ini mengalaminya.
- `WebGPURenderer` mengabaikan opsi logaritmik bila kedalaman terbalik aktif.
