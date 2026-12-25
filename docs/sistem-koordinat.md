# Sistem koordinat

Satu kerangka untuk semua tile, landmark, dan kamera. Sumbernya [PRD-03](../prd/0-fondasi/PRD-03-sistem-koordinat.md). Parameternya hanya ada di `data/kerangka.json`.

## Kerangka

| | |
|---|---|
| Proyeksi | Transverse Mercator lokal, berpusat di Ka'bah (21,422517 LU, 39,8261822 BT, [keputusan 0005](keputusan/0005-titik-asal.md)), WGS84, skala 1 |
| Sumbu | x = timur, y = atas, z = selatan. Utara = -z |
| Satuan | 1 unit = 1 meter |
| Titik asal | pusat Ka'bah, y = 0 di lantai Mataf |
| Arah | 0 = utara, 90 = timur, searah jarum jam |

"Utara" adalah utara grid. Ia tepat sama dengan utara sebenarnya di Ka'bah, dan bergeser kurang dari 0,1 derajat di tepi cakupan.

## Pemakaian

```ts
import { degrees, distance, lonLatToWorld } from '@makkah/geo'

const jamarat = lonLatToWorld(degrees(39.87254167), degrees(21.42115833))
```

```python
from geo.crs import lon_lat_to_world

x, y, z = lon_lat_to_world(39.87254167, 21.42115833)
```

- TypeScript memakai deret Krüger sendiri supaya bundle tetap kecil. Python memakai PROJ. Karena keduanya terpisah, tes vektor yang sama memeriksa dua perhitungan yang berbeda.
- `Degrees` dan `WorldMeters` adalah tipe bermerek. Tertukarnya satuan menjadi galat kompilasi. Tertukarnya bujur dan lintang **tidak** tertangkap, jadi ingat urutannya: bujur dulu.

## Ketinggian

`h` pada `lonLatToWorld` adalah tinggi di atas lantai Mataf. Elevasi DEM (datum EGM2008) diubah dulu dengan `elevationToWorldY`.

Elevasi lantai Mataf adalah **291,8 m** (EGM2008), dibaca dari GLO-30. Ini perkiraan tingkat C, bukan survei: lihat [keputusan 0006](keputusan/0006-terrain.md).

## Origin mengambang

GPU menghitung dengan float32, yang di jarak 20 km hanya teliti sekitar 2 mm. `FloatingOrigin` memindahkan origin ke dekat kamera setiap kali kamera menjauh lebih dari 2 km. Posisi logis tetap float64.

```ts
if (origin.update(kameraDunia)) akar.position.set(-origin.origin.x, -origin.origin.y, -origin.origin.z)
kamera.position.copy(origin.toLocal(kameraDunia))
```

## Penyimpangan yang disengaja

- **Kelengkungan bumi diabaikan.** Pada jarak 20 km permukaan nyata turun sekitar 31 m. Di dunia ini permukaan tetap datar.
- **Skala sedikit membesar ke arah timur dan barat**, paling banyak sekitar 5 ppm pada 20 km.

## Bukti

| Pemeriksaan | Hasil | Batas |
|---|---|---|
| Vektor uji, TypeScript dan Python | 6 dari 6 di keduanya | 1 cm |
| TypeScript lawan PROJ, 10.000 titik acak | 0,000002 mm | - |
| Bolak-balik 10.000 titik, TypeScript | 0,00001 mm | 1 mm |
| Bolak-balik 10.000 titik, Python | 0,000001 mm | 1 mm |

Jarak dari Ka'bah dibandingkan jarak geodesik WGS84:

| Titik | Geodesik | Selisih dunia ini | Selisih UTM 37N |
|---|---|---|---|
| Sudut timur laut cakupan | 22.802,891 m | +3,8 cm | -6,535 m |
| Tepi timur | 20.092,215 m | +3,3 cm | -5,756 m |
| Sudut barat daya cakupan | 18.849,248 m | +1,3 cm | -6,079 m |

Getaran kubus 1 m dilihat dari 1 m, 1920 x 1080, GPU Intel terintegrasi. Kubus ada di sudut timur laut cakupan, 22,8 km dari Ka'bah, sehingga lebih berat daripada Arafah. Batasnya 0,5 piksel.

| Keadaan | WebGPU | WebGL |
|---|---|---|
| Origin di dekat kamera | 0 | 0 |
| Origin 1.994 m dari kamera | 0,06 | 0 |
| Tanpa origin mengambang | **0,97** | 0 |

WebGL tidak bergetar karena three.js menggabungkan matriksnya di CPU dengan float64. `WebGPURenderer` menggabungkannya di shader, jadi origin mengambang wajib. Ulangi dengan `node spikes/ukur.js "presisi?renderer=webgpu"`.
