# PRD-04: Registri sumber data, lisensi, dan jejak asal

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Dibutuhkan oleh | [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md) |
| Mode Claude Code | effort high |

## Tujuan

Setiap byte yang tampil di produk bisa dilacak ke sumber dan lisensinya. Ini syarat sebelum produk dijual ke biro travel.

## Spesifikasi

- Skema `data/sumber.json`: `id`, `nama`, `url`, `lisensi`, `atribusi`, `tanggal_ambil`, `sha256`, `boleh_komersial`, `share_alike`, `catatan`. Isi awal sudah disediakan.
- **Dipakai:** Copernicus DEM GLO-30 (gratis untuk umum, wajib memuat pemberitahuan DLR/Airbus), Overture Maps Buildings (ODbL), OpenStreetMap (ODbL).
- **Dilarang:** Google Photorealistic 3D Tiles, Google Earth, dan Street View sebagai bahan model atau ukuran. Kebijakan Google melarang ekstraksi geodata, cache, dan pemakaian offline, dan menganggap pembacaan ukuran dari citra 3D-nya sebagai turunan terlarang. Model 3D dari pasar daring hanya boleh bila lisensi komersialnya tersimpan.
- **Konsekuensi ODbL:** basis data turunan (tapak gedung yang sudah digabung) harus tersedia di bawah ODbL. Pisahkan `tiles-kota` (ODbL) dari `tiles-landmark` (karya sendiri) supaya kewajibannya tidak merembet.
- `pnpm data fetch <id>` mengunduh ke `pipeline/raw/` (di-gitignore), menghitung checksum, dan menolak sumber tanpa lisensi.
- Unduhan dilakukan di komputer pemilik proyek. Sandbox awan sering memblokir S3 Copernicus dan Overture.
- Halaman `/atribusi` di web dibangkitkan dari berkas ini, tidak ditulis tangan.

## Keluaran

- `data/sumber.json`, `packages/shared/src/schema/sumber.ts` (Zod)
- `pipeline/fetch.py`, `LISENSI-DATA.md` (dibangkitkan)

## Kriteria selesai

- [x] **AC-04.1** CI gagal bila ada aset di `public/` atau manifest tile yang tidak merujuk `id` sumber.
- [x] **AC-04.2** CI gagal bila sumber dengan `boleh_komersial: false` ikut dalam build produksi.
- [x] **AC-04.3** Teks atribusi Copernicus dan OSM tampil di `/atribusi` dan tersedia sebagai komponen kecil untuk sudut layar.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Di luar lingkup

- Nasihat hukum. Sebelum kontrak travel pertama, tafsir ODbL di atas perlu dicek ahli hukum.
