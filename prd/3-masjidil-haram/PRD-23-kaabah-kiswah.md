# PRD-23: Ka'bah dan Kiswah

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-06](../../prd/0-fondasi/PRD-06-pedoman-adab.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Dibutuhkan oleh | [PRD-24](../../prd/3-masjidil-haram/PRD-24-hijr-maqam-zamzam.md), [PRD-25](../../prd/3-masjidil-haram/PRD-25-mataf.md) |
| Mode Claude Code | effort high |

## Tujuan

Objek terpenting di seluruh dunia ini. Harus tepat, bersih, dan hormat dari jarak 1 meter maupun 500 meter.

## Spesifikasi

- **Tapak bukan persegi.** Sisi: Hajar Aswad ke Iraqi 11,68 m (sisi pintu); Iraqi ke Syami 9,90 m (sisi Hijr); Syami ke Yamani 12,04 m; Yamani ke Hajar Aswad 10,18 m. Koordinat sudut siap pakai ada di `data/kaaba-tapak.json`.
- Tinggi kerja 13,1 m. Arah putar diambil dari tapak OSM; sudut-sudutnya mendekati arah mata angin, Hajar Aswad di sisi timur. Di OSM, sisi pintu mengarah 326,3 derajat dan pusat tapak bergeser 2,6 m dari titik asal ([alasan](../../docs/ukuran-konflik.md)).
- Syadzarwan (alas marmer): tinggi 25 cm, menonjol 35 cm.
- Pintu di sisi Hajar Aswad-Iraqi: 3,1 x 1,9 m, ambang sekitar 2,2 m di atas lantai Mataf.
- Mizab (talang emas) di tengah atas sisi Hijr.
- Hajar Aswad di sudut timur dalam bingkai perak, tinggi sekitar 1,5 m (konflik dengan 1,10 m, cocokkan dengan foto berlisensi).
- **Kiswah:** kain hitam dengan pola tenun halus (normal map), lipatan lembut, hizam berhuruf emas melingkar di sekitar sepertiga atas, dan sitarah di pintu. Cincin pengikat di syadzarwan. Gerak kain sangat halus di shader, amplitudo maksimal 2 cm.
- **Kaligrafi:** jangan menghasilkan teks Arab palsu. Pakai teks ayat dari sumber terverifikasi (PRD-06) yang disusun dengan font Tsuluts berlisensi. Bila belum ada, pakai motif emas tanpa huruf.
- Kiswah berganti tampilan saat musim haji (bagian bawah diangkat, kain putih): simpan sebagai varian v2, jangan sekarang.
- Interior Ka'bah tidak dibuat.

## Keluaran

- `pipeline/landmarks/kaaba.py`, `pipeline/out/landmark/kaaba.glb`
- 4 pose uji: `kaaba-dekat`, `kaaba-pintu`, `kaaba-hijr`, `kaaba-udara`

## Kriteria selesai

- [ ] **AC-23.1** Keempat sisi dan tinggi cocok dengan registri, galat di bawah 1 cm.
- [ ] **AC-23.2** LOD 0 di bawah 60 ribu segitiga dan 24 MB tekstur GPU; LOD 2 di bawah 500 segitiga.
- [ ] **AC-23.3** Tidak ada huruf Arab yang salah sambung, terbalik, atau karangan.
- [ ] **AC-23.4** Pada jarak 1 m, tenunan terlihat tanpa piksel pecah.
- [ ] **AC-23.5** Peninjau adab menyetujui sebelum tampil publik.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
