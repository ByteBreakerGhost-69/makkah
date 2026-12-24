# PRD-43: Mode pembimbing untuk manasik kelompok

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md), [PRD-46](../../prd/6-bisnis-travel/PRD-46-api-tenant.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Pembimbing travel memandu puluhan jamaah lewat satu layar atau HP masing-masing. Ini fitur yang paling membedakan produk di pasar travel.

## Spesifikasi

- Pembimbing membuka sesi dan mendapat kode 6 karakter serta QR. Jamaah bergabung dari browser tanpa akun.
- Yang disinkronkan: pose kamera, lantai, jam, hotspot terbuka, penunjuk laser. Kirim 10 kali per detik, dihaluskan di penerima. Suara tidak disiarkan; pertemuan memakai ruangan nyata, Zoom, atau WhatsApp.
- Jamaah bisa memilih "ikuti pembimbing" atau "lihat sendiri", dan kembali dengan satu ketukan.
- Mode proyektor: UI jamaah disembunyikan, teks dibesarkan, kontras dinaikkan.
- Alat pembimbing: daftar perhentian, catatan pribadi, penunjuk, sembunyikan kerumunan, pilih lantai.
- Transport WebSocket dengan satu ruang per sesi (misalnya Durable Object). Kapasitas 200 peserta, sesi berakhir otomatis setelah 4 jam.
- Data peserta: nama panggilan opsional saja, dihapus saat sesi selesai.

## Keluaran

- `apps/api/src/sesi/*`, `packages/shared/src/protocol/sesi.ts`, `apps/web/src/features/pembimbing/*`

## Kriteria selesai

- [ ] **AC-43.1** 200 klien simulasi: keterlambatan p95 di bawah 300 ms.
- [ ] **AC-43.2** Klien yang terputus 20 detik kembali sinkron dalam 2 detik.
- [ ] **AC-43.3** Kode sesi tidak bisa ditebak: ada pembatasan percobaan dan kode kedaluwarsa.
- [ ] **AC-43.4** Satu manasik nyata dengan minimal 10 peserta berjalan sampai selesai.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
