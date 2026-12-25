# PRD-29: Menara, gerbang, dan pelataran luar

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md), [PRD-26](../../prd/3-masjidil-haram/PRD-26-haram-lama.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Siluet Masjidil Haram yang langsung dikenali dari kejauhan, dan pintu masuk yang bisa dipakai jamaah sebagai patokan.

## Spesifikasi

- Jumlah menara diperiksa ulang: sumber awal menyebut 7 berdiri dan 6 dalam pembangunan. Tentukan keadaan terbaru, beri tanggal, dan buat sesuai itu.
- Menara dari kit: dasar persegi, badan bersegmen, dua balkon, puncak dengan bulan sabit. Tinggi per menara dari registri; 13 menara dalam tiga kelompok: 6 setinggi 137 m, 3 setinggi 98 m, dan 4 setinggi 135 m ([alasan](../../docs/ukuran-konflik.md)).
- Gerbang utama bernama dengan nomor: Raja Abdul Aziz, Raja Fahd, Umrah, Salam, Raja Abdullah. Daftar lengkap menjadi data `gerbang.json` dengan nama Arab, Latin, nomor, posisi, dan lantai tujuan.
- Pelataran luar: marmer, payung peneduh, tiang lampu, tempat wudu, papan arah. Properti instans.
- Papan nomor gerbang dibuat terbaca pada jarak 25 m, karena inilah informasi praktis paling berguna bagi jamaah.

## Keluaran

- `pipeline/landmarks/{menara,gerbang,pelataran}.py`, `data/gerbang.json`

## Kriteria selesai

- [ ] **AC-29.1** Siluet dari 1 km cocok jumlah dan posisi menaranya dengan data bertanggal.
- [ ] **AC-29.2** `gerbang.json` lolos skema dan siap dipakai pencarian PRD-40.
- [ ] **AC-29.3** Setiap entri gerbang punya sumber. Nomor yang tidak terverifikasi tidak ditampilkan.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Risiko dan jalan cadangan

- Penomoran gerbang bisa berubah. Tampilkan tanggal data dan anjuran mengecek petunjuk di lokasi.
