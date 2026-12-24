# PRD-50: Paket harga dan penagihan

| | |
|---|---|
| Fase | 6, Bisnis travel |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Cara menerima uang yang sederhana dulu, otomatis belakangan.

## Spesifikasi

- Usulan awal, **harga diisi pemilik proyek setelah berbicara dengan minimal 5 biro**:

| Paket | Untuk | Isi |
|---|---|---|
| Demo | uji coba 14 hari | semua fitur, tanda air "Demo" |
| Dasar | biro kecil | subdomain, 5 paket, tombol WhatsApp |
| Pro | biro aktif | domain sendiri, paket tak terbatas, mode pembimbing, laporan |
| Khusus | grup besar | hotel tambahan dimodelkan, pelatihan, SLA |

- **Tahap 1:** aktivasi manual. Admin membuat tagihan PDF, biro transfer, admin menandai lunas. Cukup untuk 20 pelanggan pertama.
- **Tahap 2:** gerbang pembayaran Indonesia (Midtrans atau Xendit) dengan QRIS dan virtual account. Webhook idempoten dengan verifikasi tanda tangan.
- Kuota ditegakkan di API, bukan hanya di UI.
- Langganan habis: situs tetap hidup 14 hari dengan pemberitahuan ke pemilik, lalu tampil tanpa merek. Jangan mematikan tur mendadak saat jamaah biro sedang memakainya.
- Uang jamaah tidak pernah lewat produk ini. Tidak ada pemesanan umrah di dalam aplikasi.

## Keluaran

- `apps/api/src/{langganan,tagihan}/*`, `apps/web/src/dasbor/langganan.tsx`, panel admin internal

## Kriteria selesai

- [ ] **AC-50.1** Webhook yang sama dikirim 5 kali hanya mengubah status satu kali.
- [ ] **AC-50.2** Webhook dengan tanda tangan salah ditolak dan tercatat.
- [ ] **AC-50.3** Melampaui kuota menghasilkan pesan jelas dan jalan naik paket.
- [ ] **AC-50.4** Seluruh siklus demo, aktif, jatuh tempo, tenggang, turun paket lulus uji dengan waktu simulasi.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
