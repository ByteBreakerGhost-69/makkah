# PRD-24: Hijr Ismail, Maqam Ibrahim, dan penanda Zamzam

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-23](../../prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md) |
| Dibutuhkan oleh | [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Melengkapi elemen di sekitar Ka'bah yang selalu ditanyakan jamaah.

## Spesifikasi

- **Hijr Ismail:** dinding setengah lingkaran marmer putih di sisi Iraqi-Syami. Tinggi 1,32 m, tebal 1,5 m, jari-jari dalam 4,63 m, celah timur 2,30 m dan barat 2,23 m ([alasan](../../docs/ukuran-konflik.md)). Dua celah masuk di kedua ujung, tidak menyambung ke Ka'bah. Lantai marmer dengan garis, lampu berdiri di atas dinding.
- Dinding dibuat sebagai busur parametrik dari `ukuran.json`: jari-jari dalam, tebal, dan lebar celah masing-masing satu parameter.
- **Maqam Ibrahim:** kotak kaca berbingkai keemasan dengan kubah kecil di atas alas marmer, di sisi pintu Ka'bah. Isi batu ditampilkan sederhana. Jarak dari Ka'bah 9,34 m menurut OSM, tingkat B ([alasan](../../docs/ukuran-konflik.md)).
- **Zamzam:** sumur berada di bawah Mataf, sekitar 21 m di timur Ka'bah, dan mulutnya sudah diturunkan ke ruang bawah tanah. Di permukaan **tidak ada bangunan sumur**. Tampilkan hanya penanda info dan ilustrasi potongan di panel, dengan kedalaman sekitar 30 m.
- Lampu hijau dan garis sejajar Hajar Aswad sebagai penanda awal putaran: penanda lampu dibuat; garis lantai tidak dibuat bila sumber terkini menyatakan sudah dihapus.

## Keluaran

- `pipeline/landmarks/{hijr,maqam}.py` dan GLB-nya
- Entri hotspot awal untuk PRD-41

## Kriteria selesai

- [ ] **AC-24.1** Kedua celah masuk Hijr lebih lebar dari 0,7 m, sehingga kapsul pejalan PRD-16 bisa lewat.
- [ ] **AC-24.2** Tidak ada bangunan Zamzam di permukaan Mataf.
- [ ] **AC-24.3** Semua angka berasal dari registri, tidak ada angka ajaib di skrip.
- [ ] **AC-24.4** Posisi Maqam di sisi yang benar, dibuktikan lewat pose uji dari udara.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
