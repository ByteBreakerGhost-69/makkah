# PRD-35: Arafah: Jabal ar-Rahmah dan Namirah

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-11](../../prd/1-data-kota/PRD-11-pipeline-3d-tiles.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Dibutuhkan oleh | [PRD-37](../../prd/4-masyair-kota/PRD-37-koridor-transportasi.md), [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md) |
| Mode Claude Code | effort high |

## Tujuan

Puncak perjalanan haji: dataran luas, bukit batu, dan masjid besar.

## Spesifikasi

- Luas kawasan sekitar 33 km2, sekitar 20 km dari Masjidil Haram.
- **Jabal ar-Rahmah:** panjang sekitar 300 m, keliling sekitar 640 m, naik sekitar 65 m dari tanah sekitarnya, tugu 7 m di puncak. DEM 30 m terlalu kasar, jadi bukit dipahat ulang secara prosedural: massa dari DEM, ditambah batu granit instans dan tangga sampai puncak.
- **Masjid Namirah:** luas lebih dari 110.000 m2, enam menara 60 m, tiga kubah, sepuluh pintu utama. Pembagian area masjid yang berada di dalam dan di luar batas Arafah dijelaskan di hotspot, dengan sumber dan peninjau.
- Pohon mimba berjajar di jalan, instans dengan dua LOD. Tiang penyemprot kabut air.
- Tenda musim haji memakai sistem PRD-32.
- Batas Arafah dari `data/batas-masyair.geojson`, dengan catatan yang sama seperti PRD-34.

## Keluaran

- `pipeline/landmarks/{jabal_rahmah,namirah}.py`, `pipeline/vegetation/mimba.py`, 5 pose uji

## Kriteria selesai

- [ ] **AC-35.1** Tinggi dan keliling bukit menyimpang di bawah 5% dari registri.
- [ ] **AC-35.2** Pejalan bisa naik ke puncak lewat tangga.
- [ ] **AC-35.3** Jumlah menara, kubah, dan pintu Namirah sesuai.
- [ ] **AC-35.4** Jarak lurus Ka'bah ke puncak Jabal ar-Rahmah cocok dengan jarak geodesik koordinat sumbernya, galat di bawah 0,1%.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
