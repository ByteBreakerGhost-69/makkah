# PRD-37: Koridor antar situs dan transportasi

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-09](../../prd/1-data-kota/PRD-09-jalan-terowongan.md), [PRD-33](../../prd/4-masyair-kota/PRD-33-jamarat.md), [PRD-34](../../prd/4-masyair-kota/PRD-34-muzdalifah.md), [PRD-35](../../prd/4-masyair-kota/PRD-35-arafah.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Menunjukkan jarak dan cara berpindah yang sebenarnya, supaya calon jamaah bisa membayangkan perjalanannya.

## Spesifikasi

- Jalur pejalan kaki Arafah, Muzdalifah, Mina, Jamarat, Haram dari graf jalan PRD-09. Tampilkan panjang, taksiran waktu jalan (4 km/jam), dan beda ketinggian.
- Kereta Masyair: rel layang dan stasiun sebagai geometri sederhana di sepanjang jalur OSM. Stasiun Haramain sebagai landmark massa.
- Terminal bus utama di sekitar Haram sebagai titik data bertanggal.
- **Mode perjalanan dipercepat:** kamera menyusuri rute dalam 60-90 detik dengan jarak berjalan di layar, bisa dijeda di setiap titik.
- Profil ketinggian kecil di bawah layar.
- Kereta statis atau bergerak pelan sepanjang rel, tanpa jadwal.
- Semua angka waktu ditulis sebagai taksiran di hari biasa. Saat haji, waktunya jauh lebih lama.

## Keluaran

- `packages/engine/src/route/{plan,playback}.ts`, `pipeline/landmarks/kereta.py`
- `packages/content/rute/*.json`

## Kriteria selesai

- [ ] **AC-37.1** Panjang rute dari graf berselisih di bawah 3% terhadap pengukuran jalur yang sama di sumber peta terbuka lain.
- [ ] **AC-37.2** Perjalanan dipercepat berjalan mulus tanpa menunggu tile lebih dari 1 detik di 4G.
- [ ] **AC-37.3** Tidak ada klaim jadwal atau tarif transportasi.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
