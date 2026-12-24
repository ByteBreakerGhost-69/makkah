# PRD-48: Hotel, paket, dan jarak sebenarnya ke Haram

| | |
|---|---|
| Fase | 6, Bisnis travel |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-31](../../prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md), [PRD-40](../../prd/5-pengalaman/PRD-40-peta-pencarian.md), [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Menjawab pertanyaan yang paling sering diajukan calon jamaah: "hotelnya seberapa jauh?"

## Spesifikasi

- Biro membuat paket: nama, tanggal, durasi, hotel Makkah, kisaran harga (opsional), maskapai, catatan. Hotel dipilih dari `hotel.json` atau pin manual.
- Untuk tiap hotel tampilkan jarak **jalan kaki** dari pintu hotel ke gerbang terdekat dan ke tepi Mataf, waktu tempuh pada tiga kecepatan (muda 5 km/jam, umum 4, lansia 2,5), tanjakan, serta jumlah anak tangga bila diketahui.
- Tombol **"Jalani rutenya"**: pengguna berjalan virtual dari hotel ke Haram, kecepatan normal atau 8 kali.
- Perbandingan dua hotel berdampingan.
- Label tegas: "perkiraan dari data peta per [tanggal]; pintu dan jalur bisa ditutup petugas".
- Pin manual biro diberi label "posisi dari biro". Jarak dihitung sistem dan tidak bisa diketik biro, supaya angkanya dipercaya jamaah.
- Pemandangan dari kamar tidak diklaim.

## Keluaran

- `apps/web/src/features/{paket,hotel,rute}/*`, `apps/api/src/routes/paket.ts`
- `packages/geo/src/rute-pejalan.ts`

## Kriteria selesai

- [ ] **AC-48.1** Jarak 10 hotel uji berselisih di bawah 8% dari pengukuran rute jalan kaki sumber peta lain.
- [ ] **AC-48.2** "Jalani rutenya" berhasil untuk semua hotel di radius 1,5 km.
- [ ] **AC-48.3** Tidak ada jalan API bagi biro untuk mengirim angka jarak sendiri.
- [ ] **AC-48.4** Halaman paket memuat di bawah 3 detik tanpa menunggu dunia 3D.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
