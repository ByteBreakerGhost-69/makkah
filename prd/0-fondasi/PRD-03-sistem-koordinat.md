# PRD-03: Sistem koordinat dan skala 1:1

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Dibutuhkan oleh | [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md), [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md) |
| Mode Claude Code | effort high |

## Tujuan

Satu kerangka acuan tunggal sehingga semua tile, landmark, dan kamera sepakat soal posisi, arah, dan panjang.

## Spesifikasi

- **Proyeksi:** Transverse Mercator lokal berpusat di Ka'bah: `+proj=tmerc +lat_0=21.422517 +lon_0=39.8261822 +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m`.
- **Mengapa bukan UTM 37N:** faktor skalanya di Makkah sekitar 0,99969, jadi 1 km nyata hanya 999,69 m di grid dan meleset sekitar 6 m pada jarak Arafah. Dengan proyeksi lokal, penyimpangan pada jarak 20 km sekitar 5 ppm (10 cm).
- **Sumbu three.js:** x = timur, y = atas, z = selatan (utara = -z). `y = 0` adalah lantai Mataf.
- **Ketinggian** memakai datum EGM2008 dari DEM, lalu dikurangi tinggi lantai Mataf. Simpan konstanta `MATAF_ELEVATION_M` di satu tempat; nilainya diisi PRD-07.
- **Kelengkungan bumi diabaikan.** Pada jarak 20 km permukaan nyata turun sekitar 31 m; catat sebagai penyimpangan yang disengaja di dokumen.
- **Presisi float32:** pada jarak 20 km resolusinya sekitar 2 mm, tetapi perkalian matriks memperbesar getaran. Gunakan origin mengambang: geser akar dunia saat kamera lebih dari 2 km dari origin aktif. Koordinat logis disimpan sebagai `number` (float64).
- API `packages/geo`: `lonLatToWorld(lon, lat, h)`, `worldToLonLat(v)`, `bearing(a, b)`, `distance(a, b)`. Tipe bermerek `WorldMeters` dan `Degrees` mencegah tertukarnya satuan.

## Keluaran

- `packages/geo/src/{crs,frame,floating-origin}.ts` beserta tes
- `pipeline/geo/crs.py` dengan definisi yang sama
- `data/vektor-uji-crs.json` (sudah disediakan di paket ini)

## Kriteria selesai

- [x] **AC-03.1** Semua vektor uji di `data/vektor-uji-crs.json` cocok dengan toleransi 1 cm di TypeScript dan Python.
- [x] **AC-03.2** Konversi bolak-balik 10.000 titik acak dalam cakupan punya galat maksimum di bawah 1 mm.
- [x] **AC-03.3** Kubus uji 1 m di Arafah tidak bergetar lebih dari 0,5 piksel saat kamera diam 1 m darinya.

## Verifikasi

```bash
pnpm --filter geo test
uv run --directory pipeline pytest tests/test_crs.py
```
