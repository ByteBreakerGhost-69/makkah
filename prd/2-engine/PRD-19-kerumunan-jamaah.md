# PRD-19: Kerumunan jamaah

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-16](../../prd/2-engine/PRD-16-tabrakan-navmesh.md), [PRD-25](../../prd/3-masjidil-haram/PRD-25-mataf.md) |
| Dibutuhkan oleh | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md) |
| Mode Claude Code | effort high |

## Tujuan

Mataf terasa hidup, dengan arah tawaf yang benar dan biaya render terkendali.

## Spesifikasi

- **Arah tawaf berlawanan jarum jam** dilihat dari atas, Ka'bah di sebelah kiri jamaah, putaran dimulai sejajar Hajar Aswad, dan di luar dinding Hijr Ismail.
- Jumlah: Rendah 150, Sedang 800, Tinggi 4.000, Ultra 12.000. Pengguna bisa mematikannya.
- Gerak: medan aliran di sekitar Ka'bah ditambah penghindaran lokal sederhana. Kecepatan 0,6-1,3 m/s, lebih lambat di dekat Ka'bah. Di WebGPU pakai compute shader; di WebGL tekstur data.
- Figur: 8 siluet (pria ihram, wanita berbagai abaya dan kerudung, lansia, pengguna kursi roda beserta pendorong), tanpa detail wajah. Animasi vertex texture 3 siklus.
- LOD: mesh 1.500 segitiga sampai 15 m, 300 segitiga sampai 50 m, impostor setelahnya.
- Tiga skenario: `lengang`, `ramai`, `waktu_salat` (saf melingkar menghadap Ka'bah, berdiri diam, tanpa animasi rukuk atau sujud yang berpotensi terlihat salah).
- Jamaah menyingkir halus dari kamera pada radius 1 m.

## Keluaran

- `packages/engine/src/crowd/{flow-field,simulate,render,scenario}.ts`, `pipeline/crowd/*.py`

## Kriteria selesai

- [ ] **AC-19.1** Tes sudut: momentum sudut rata-rata kerumunan selalu berlawanan jarum jam.
- [ ] **AC-19.2** 0 jamaah memasuki Ka'bah atau Hijr Ismail selama simulasi 10 menit.
- [ ] **AC-19.3** 4.000 jamaah menambah kurang dari 3 ms per frame di laptop acuan.
- [ ] **AC-19.4** Peninjau adab menyetujui pakaian dan perilaku figur.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Di luar lingkup

- Simulasi evakuasi atau kepadatan untuk keperluan keselamatan. Hasil simulasi ini tidak boleh dipakai untuk itu.
