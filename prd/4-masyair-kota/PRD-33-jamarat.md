# PRD-33: Kompleks Jamarat

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md), [PRD-32](../../prd/4-masyair-kota/PRD-32-mina-tenda.md) |
| Dibutuhkan oleh | [PRD-37](../../prd/4-masyair-kota/PRD-37-koridor-transportasi.md), [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md) |
| Mode Claude Code | effort high |

## Tujuan

Bangunan lontar jumrah bertingkat, yang tata alurnya sering membingungkan jamaah.

## Spesifikasi

- Panjang 950 m, lebar 80 m, lima lantai setinggi 12 m per lantai.
- Tiga jamarah: Ula, Wustha, Aqabah, berurutan dari arah Mina ke arah Makkah. Dindingnya berpenampang lonjong menembus semua lantai. Jarak Ula-Wustha 153,1 m dan Wustha-Aqabah 235,8 m dari OSM, tingkat B ([alasan](../../docs/ukuran-konflik.md)).
- Ramp masuk dan keluar terpisah per lantai: 11 pintu masuk dan 12 pintu keluar menurut Saudipedia. Arus satu arah ditampilkan dengan panah lantai.
- Enam gedung layanan, atap tenda peneduh di lantai teratas, dan menara helipad sebagai massa sederhana.
- **Tidak menampilkan peristiwa kecelakaan** masa lalu dalam bentuk apa pun.
- Tidak ada interaksi melempar batu. Penjelasan urutan lewat hotspot dan tur.
- Tampilan potongan (cutaway): pengguna bisa memilih lantai, lantai di atasnya memudar.

## Keluaran

- `pipeline/landmarks/jamarat.py`, GLB per lantai, 4 pose uji

## Kriteria selesai

- [ ] **AC-33.1** Panjang, lebar, dan tinggi lantai cocok dengan registri, galat di bawah 1%.
- [ ] **AC-33.2** Urutan Ula, Wustha, Aqabah benar dilihat dari arah kedatangan Mina.
- [ ] **AC-33.3** Setiap lantai bisa dijalani dari ramp masuk ke ramp keluar.
- [ ] **AC-33.4** Mode potongan bekerja pada tingkat Rendah.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
