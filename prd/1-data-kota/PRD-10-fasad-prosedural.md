# PRD-10: Generator fasad prosedural

| | |
|---|---|
| Fase | 1, Data kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-08](../../prd/1-data-kota/PRD-08-bangunan-kota.md) |
| Dibutuhkan oleh | [PRD-18](../../prd/2-engine/PRD-18-material-malam.md), [PRD-31](../../prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Mengubah puluhan ribu kotak menjadi kota yang terbaca sebagai Makkah, tanpa memodelkan gedung satu per satu.

## Spesifikasi

- Klasifikasi 6 tipe dari tinggi, luas, lokasi, dan kelas OSM: `hotel_menara`, `hotel_menengah`, `apartemen`, `ruko`, `rumah_lereng`, `utilitas`. Klasifikasi deterministik dengan seed dari ID bangunan.
- Fasad dibuat di shader, bukan geometri: UV dalam meter, parameter per bangunan (`tinggi_lantai`, `lebar_modul`, `rasio_jendela`, `palet`, `seed`) dikemas di atribut per fitur.
- Atlas KTX2 ukuran 2048: 8 modul jendela, 4 roshan (jendela kayu menonjol khas Hijaz), 4 balkon, 4 lantai toko, 4 material dinding.
- Geometri tambahan hanya di LOD 0 dan jarak kurang dari 150 m: parapet, tangki air, unit AC, kepala tangga, piringan satelit. Semuanya instans.
- Palet diambil dari warna dominan kota: krem, pasir, putih kusam, cokelat muda, abu batu. Hindari warna jenuh.
- Papan nama toko memakai teks generik ("مطعم", "صيدلية"), bukan merek nyata.

## Keluaran

- `packages/engine/src/materials/facade.ts` (TSL, atau GLSL sesuai keputusan PRD-02)
- `pipeline/buildings/classify.py`, `pipeline/textures/facade_atlas.py`
- Halaman `apps/web/lab/fasad` menampilkan 6 tipe berdampingan

## Kriteria selesai

- [ ] **AC-10.1** ID yang sama selalu menghasilkan fasad yang sama di dua build.
- [ ] **AC-10.2** Tambahan biaya GPU di bawah 1,5 ms pada desktop acuan dibanding material polos.
- [ ] **AC-10.3** Tidak ada jendela terpotong di sudut gedung pada 50 sampel acak.
- [ ] **AC-10.4** Dari 6 tangkapan layar udara dan jalan, tidak terlihat pola berulang yang mencolok dalam satu blok.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Risiko dan jalan cadangan

- Jika shader terlalu berat di HP, tingkat Rendah memakai tekstur fasad terpanggang per tipe.
