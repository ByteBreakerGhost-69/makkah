# PRD-00: Piagam produk dan batas "1:1"

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | tidak ada |
| Dibutuhkan oleh | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Mode Claude Code | effort high |

## Tujuan

Menetapkan apa yang dibangun, untuk siapa, dan apa arti "1:1" supaya PRD lain tidak menafsirkannya sendiri-sendiri. PRD ini menghasilkan dokumen, bukan kode.

## Spesifikasi

- **Produk:** Makkah skala 1:1 yang dibuka di browser tanpa instalasi. Satu unit di dunia 3D sama dengan satu meter di lapangan.
- **Tiga pengguna:** (1) orang umum yang ingin tur dan belajar; (2) biro travel umrah yang memakai tur sebagai alat jual dan pembekalan jamaah; (3) calon klien atau perekrut yang menilai karya ini sebagai portofolio.
- **Cakupan:** kotak lintang 21,30-21,52 dan bujur 39,70-40,02 (sekitar 33 x 24 km), mencakup kota Makkah, Mina, Muzdalifah, dan Arafah.
- **"1:1" berarti skala dan posisi, bukan detail sentimeter di semua tempat.** Setiap objek diberi satu dari tiga tingkat akurasi:
  - **A, terukur:** dimensi punya sumber tertulis di `data/ukuran.json`. Contoh: sisi Ka'bah, tinggi menara jam.
  - **B, turunan data terbuka:** tapak dari OSM/Overture, elevasi dari Copernicus DEM. Contoh: mayoritas gedung kota.
  - **C, rekonstruksi wajar:** bentuk masuk akal tanpa sumber ukuran. Contoh: fasad gedung biasa, interior yang tidak terdokumentasi.
- Tingkat akurasi tersimpan sebagai metadata dan terlihat oleh pengguna di panel info objek. Jangan pernah menampilkan tingkat C seolah-olah terukur.
- **Pembeda dari aplikasi yang sudah ada** (vMakkah, VHAJJ dari kementerian Saudi, Salik Al-Mashaer): langsung di browser, seluruh kota dalam satu dunia menerus, dan bisa diberi merek biro travel.
- **Metrik keberhasilan v1:** 60% pengunjung mencapai tampilan Ka'bah interaktif; median waktu ke adegan pertama di bawah 6 detik pada 4G; minimal 3 biro travel mencoba demo; 0 temuan adab tingkat berat yang terbuka saat rilis.

## Keluaran

- `docs/piagam.md` berisi keputusan di atas
- `docs/glosarium.md`: istilah Arab, Indonesia, Inggris, dan ID kode (contoh: Mas'a = `masaa`)
- `docs/keputusan/0001-arti-satu-banding-satu.md`

## Kriteria selesai

- [x] **AC-00.1** Ketiga tingkat akurasi punya definisi, contoh, dan aturan tampilan.
- [x] **AC-00.2** Glosarium memuat minimal 60 istilah, dan setiap ID kode unik.
- [x] **AC-00.3** Daftar "di luar lingkup" disalin ke `docs/piagam.md`.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".

## Di luar lingkup

- Simulasi manasik bernilai (skor, lulus atau tidak). Tur boleh menjelaskan urutan umrah, tetapi tidak menguji ibadah.
- Multiplayer umum, VR headset, dan aplikasi native. Boleh menjadi v2.
- Klaim afiliasi resmi dengan otoritas Saudi mana pun.
