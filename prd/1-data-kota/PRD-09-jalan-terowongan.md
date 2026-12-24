# PRD-09: Jalan, terowongan, jalur pejalan kaki, dan tata guna lahan

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md) |
| Dibutuhkan oleh | [PRD-37](../../prd/4-masyair-kota/PRD-37-koridor-transportasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Jaringan jalan yang menempel di terrain dan bisa dilalui, termasuk terowongan gunung yang menjadi ciri Makkah.

## Spesifikasi

- Sumber: OSM (`highway`, `tunnel`, `bridge`, `layer`, `lanes`, `width`) dilengkapi Overture Transportation.
- Lebar: `width` bila ada; lalu `lanes x 3,5 m`; lalu tabel bawaan per kelas (motorway 14 m, primary 10,5 m, residential 6 m, footway 2,5 m).
- Jalan permukaan: tanah di bawahnya diratakan melintang sampai tepi bahu, dengan kemiringan memanjang maksimal 12% (atau kemiringan asli bila memang curam).
- **Terowongan:** jangan menggali terrain. Buat tabung terpisah dengan portal, dan potong terrain di mulut portal memakai masker stensil atau lubang mesh. Elevasi diinterpolasi antar portal.
- Jembatan: dek setebal 1,2 m, ketinggian dari `layer x 6 m`, tiang tiap 30 m.
- Tata guna lahan (pasir, aspal, taman, makam) menjadi tekstur splat untuk terrain, 1 piksel per 2 m di inti dan 1 per 8 m di pinggiran.
- Keluarkan graf jalan `graf-jalan.bin` untuk rute (PRD-37, PRD-48) dan lampu jalan (PRD-18).

## Keluaran

- `pipeline/roads/{extract,profile,mesh,graph}.py`
- `pipeline/out/{jalan.glb,graf-jalan.bin,splat/*.ktx2}`

## Kriteria selesai

- [ ] **AC-09.1** Tidak ada segmen jalan yang tertutup terrain lebih dari 5 cm pada 1.000 titik sampel.
- [ ] **AC-09.2** Komponen graf terbesar memuat minimal 95% panjang jalan mobil.
- [ ] **AC-09.3** Kamera pejalan kaki bisa melewati satu terowongan dari ujung ke ujung tanpa menembus gunung.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Di luar lingkup

- Simulasi lalu lintas dan rambu.
