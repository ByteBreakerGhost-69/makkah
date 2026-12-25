# 0005: Titik asal di pusat tapak Ka'bah menurut OSM

| | |
|---|---|
| Status | diterima, diputuskan pemilik proyek |
| Tanggal | 2026-12-25 |
| Asal | [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), dikerjakan di awal PRD-07 |
| Berdampak ke | PRD-03, PRD-17, dan semua PRD yang memakai koordinat dunia |

## Masalah

Titik asal lama, 21,4225 LU dan 39,8262 BT, adalah angka bulat. Jaraknya 2,64 m dari pusat tapak Ka'bah di OpenStreetMap, padahal aturan proyek dan zona larangan kamera menganggap Ka'bah tepat di titik nol.

## Keputusan

Titik asal menjadi **21,422517 LU, 39,8261822 BT**: titik berat poligon Ka'bah (OSM way 103914569, data 25 Desember 2026), dibulatkan ke 7 desimal atau sekitar 1 cm. Zona larangan kamera tidak perlu digeser.

## Yang perlu diketahui

- Ini ketelitian terhadap OSM, bukan terhadap survei. Letak OSM sendiri bisa meleset beberapa meter dari posisi sebenarnya.
- Bila OSM berubah, titik asal **tidak** ikut berubah. Menggesernya lagi berarti membangun ulang semua data.
- Semua lapisan kota (Overture, OSM) memakai acuan yang sama, jadi letak relatifnya konsisten.
