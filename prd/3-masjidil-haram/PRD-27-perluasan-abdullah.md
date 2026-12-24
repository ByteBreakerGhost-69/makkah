# PRD-27: Perluasan Raja Abdullah

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-26](../../prd/3-masjidil-haram/PRD-26-haram-lama.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Sayap utara raksasa yang menjadi jalur masuk banyak jamaah.

## Spesifikasi

- Tapak dan massa dari OSM/Overture. Area perluasan 2015 disebut mencapai 456.000 m2 untuk keseluruhan proyek besar; angka ini konteks, bukan ukuran satu gedung.
- Unsur khas: gerbang utama Raja Abdullah dengan lengkungan tinggi, aula dalam dengan kubah kaca atau geser, halaman dalam, dan jembatan penghubung ke bangunan lama.
- Material lebih terang dan lebih modern: marmer krem, panel berpola geometris, aksen emas dan biru.
- Kubah bergerak: dua keadaan (terbuka dan tertutup) dengan animasi 20 detik, dipicu dari panel info saja.
- Sel dan portal sama seperti PRD-26. Detail aula hanya dimuat saat kamera dalam radius 150 m.
- Interior yang belum punya acuan ditutup dengan pintu tertutup dan label "belum direkonstruksi". Lebih baik jujur daripada mengarang ruangan.

## Keluaran

- `pipeline/landmarks/haram_abdullah/*.py` dan GLB
- 3 pose uji: gerbang, aula, atap

## Kriteria selesai

- [ ] **AC-27.1** Tapak luar menyimpang di bawah 1,5 m dari data sumber.
- [ ] **AC-27.2** Jalur jalan kaki dari pelataran utara ke Mataf lewat sayap ini berfungsi.
- [ ] **AC-27.3** Menambah landmark ini tidak menaikkan muatan awal di `spawn_utama` lebih dari 300 KB.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
