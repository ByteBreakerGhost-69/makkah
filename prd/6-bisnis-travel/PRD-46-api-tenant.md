# PRD-46: API, autentikasi, dan multi-tenant

| | |
|---|---|
| Fase | 6, Bisnis travel |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md) |
| Dibutuhkan oleh | [PRD-43](../../prd/5-pengalaman/PRD-43-mode-pembimbing.md), [PRD-47](../../prd/6-bisnis-travel/PRD-47-white-label.md), [PRD-53](../../prd/7-rilis/PRD-53-keamanan-privasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Tulang punggung sisi bisnis: akun biro, anggota tim, dan data yang terpisah rapat antar biro.

## Spesifikasi

- `apps/api`: Hono dengan TypeScript, Postgres lewat Drizzle, validasi Zod, dan klien bertipe yang dibagi ke web.
- Tabel: `biro`, `pengguna`, `keanggotaan` (peran `pemilik`, `admin`, `pembimbing`), `situs`, `paket`, `hotel_biro`, `prospek`, `sesi`, `langganan`, `log_audit`.
- **Isolasi:** setiap tabel tenant punya `biro_id`, Row Level Security Postgres aktif, dan konteks tenant diset per transaksi. Lapisan API tidak menjadi satu-satunya penjaga.
- Masuk lewat tautan email atau Google. Tanpa kata sandi sendiri. Sesi memakai cookie `httpOnly`, `secure`, `sameSite=lax`.
- Pengunjung umum tidak pernah perlu akun.
- Konvensi galat tunggal: `{ kode, pesan, detail? }` dengan pesan bahasa Indonesia yang bisa ditampilkan.
- Migrasi maju saja, diuji di basis data sementara pada CI. Seed berisi dua biro contoh dengan nama rekaan.

## Keluaran

- `apps/api/src/{routes,db,auth,middleware}/*`, `apps/api/drizzle/*`
- `docs/api.md` dibangkitkan dari skema

## Kriteria selesai

- [ ] **AC-46.1** Uji isolasi: biro A mencoba membaca dan mengubah semua sumber daya biro B di setiap endpoint, seluruhnya ditolak.
- [ ] **AC-46.2** Menghapus filter `biro_id` di satu kueri tetap tidak membocorkan data (RLS terbukti).
- [ ] **AC-46.3** p95 endpoint baca di bawah 150 ms dari Jakarta.
- [ ] **AC-46.4** Endpoint tulis punya pembatasan laju.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
