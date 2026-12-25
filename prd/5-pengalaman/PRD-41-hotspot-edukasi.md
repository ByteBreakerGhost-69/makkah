# PRD-41: Hotspot dan konten edukasi

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-06](../../prd/0-fondasi/PRD-06-pedoman-adab.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md), [PRD-24](../../prd/3-masjidil-haram/PRD-24-hijr-maqam-zamzam.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md) |
| Dibutuhkan oleh | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md), [PRD-44](../../prd/5-pengalaman/PRD-44-bahasa-aksesibilitas.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Penjelasan singkat dan tepercaya yang muncul di tempatnya.

## Spesifikasi

- Skema konten: `id`, `posisi`, `judul`, `ringkas` (maks 40 kata), `isi` (maks 180 kata), `istilah_arab`, `fakta[]` dengan sumber, `akurasi`, `status`, `peninjau`, `gambar[]` berlisensi.
- Skema memperluas `skemaKonten` dari `packages/content`: `peninjau` disimpan di `tinjauan` bersama tanggal dan hash isi, dan ayat atau doa disebut lewat `kutipan` ([pedoman adab](../../docs/adab.md)).
- `akurasi` memuat label objek dan rincian per ukuran ([keputusan 0001](../../docs/keputusan/0001-arti-satu-banding-satu.md)).
- 40 hotspot v1: 14 Haram, 4 kawasan, 5 Mina-Jamarat, 3 Muzdalifah, 5 Arafah, 9 situs sejarah. MVP: 10 hotspot di sekitar Ka'bah dan Mataf.
- Tampilan: titik halus di dunia yang membesar saat didekati. Maksimal 6 terlihat bersamaan, tidak pernah menutupi Ka'bah.
- Panel: judul, istilah Arab dengan harakat, isi, angka penting, label akurasi, sumber, tombol dengar.
- Gaya bahasa: kalimat pendek, sapaan "Anda", hangat tetapi tidak menggurui. Setiap istilah Arab dijelaskan pada pemunculan pertama.
- **Alur penulisan:** AI membuat draf dari sumber yang dikutip; pemeriksa kedua mencocokkan tiap kalimat fakta dengan sumbernya; manusia meninjau; baru terbit.
- Dalil hanya dari sumber PRD-06. Hadis disertai perawi dan derajat menurut rujukan yang disebut.

## Keluaran

- `packages/content/hotspot/*.json`, `apps/web/src/features/hotspot/*`
- `scripts/cek-konten.ts`: panjang, sumber, status, dan tautan mati

## Kriteria selesai

- [ ] **AC-41.1** Setiap angka di konten cocok dengan `data/ukuran.json` (diperiksa otomatis).
- [ ] **AC-41.2** Tidak ada hotspot terbit tanpa peninjau manusia.
- [ ] **AC-41.3** Panel bisa dibuka, dibaca, dan ditutup dengan pembaca layar.
- [ ] **AC-41.4** Tautan langsung `#h=<id>` membuka hotspot dan mengarahkan kamera.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
