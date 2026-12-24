# PRD-49: Prospek WhatsApp dan laporan biro

| | |
|---|---|
| Fase | 6, Bisnis travel |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Mengubah kekaguman menjadi percakapan WhatsApp, dan membuktikan nilainya kepada biro.

## Spesifikasi

- Tombol "Tanya paket ini" membuka `wa.me` dengan pesan terisi: nama paket, tanggal, hotel, dan kode rujukan pendek. **Tidak mengirim apa pun otomatis**, pengguna yang menekan kirim.
- Formulir singkat opsional (nama, nomor, jumlah jamaah, bulan) dengan persetujuan eksplisit dan tujuan yang tertulis jelas.
- Tombol muncul di halaman paket, di akhir tur, dan di bilah menu. **Tidak pernah muncul di atas adegan Haram atau masyair.**
- Dasbor biro: pengunjung, tur selesai, hotel yang paling banyak dijalani, klik WhatsApp, prospek. Rentang 7, 30, dan 90 hari. Ekspor CSV.
- Status prospek: baru, dihubungi, jadi, batal. Catatan tim.
- Ringkasan mingguan lewat email ke pemilik biro.
- Data prospek milik biro yang bersangkutan. Produk tidak menjual atau memakainya untuk biro lain. Dihapus otomatis setelah 12 bulan bila tidak diperpanjang.

## Keluaran

- `apps/web/src/features/prospek/*`, `apps/api/src/routes/{prospek,laporan}.ts`

## Kriteria selesai

- [ ] **AC-49.1** Pesan WhatsApp terisi benar di Android, iOS, dan WhatsApp Web, termasuk karakter khusus.
- [ ] **AC-49.2** Angka dasbor cocok dengan peristiwa mentah pada data uji (selisih 0).
- [ ] **AC-49.3** Formulir tanpa persetujuan tidak bisa dikirim.
- [ ] **AC-49.4** Permintaan hapus data terpenuhi dari dasbor dalam satu tindakan.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
