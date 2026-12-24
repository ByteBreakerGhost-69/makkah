# PRD-47: Situs bermerek biro

| | |
|---|---|
| Fase | 6, Bisnis travel |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md), [PRD-46](../../prd/6-bisnis-travel/PRD-46-api-tenant.md) |
| Dibutuhkan oleh | [PRD-48](../../prd/6-bisnis-travel/PRD-48-hotel-jarak.md), [PRD-49](../../prd/6-bisnis-travel/PRD-49-prospek-whatsapp.md), [PRD-50](../../prd/6-bisnis-travel/PRD-50-harga-penagihan.md), [PRD-51](../../prd/7-rilis/PRD-51-pwa-luring.md) |
| Mode Claude Code | effort high |

## Tujuan

Biro travel mendapat tur dengan logo dan domainnya sendiri dalam waktu kurang dari 15 menit.

## Spesifikasi

- Alamat `namabiro.<domain-produk>` atau domain sendiri (CNAME dengan verifikasi otomatis).
- Yang bisa diatur: logo, warna aksen (kontras diperiksa otomatis), nama, kontak WhatsApp, kalimat sambutan, tur unggulan, paket yang ditampilkan.
- Yang **tidak** bisa diatur: isi keagamaan, label akurasi, atribusi data, label rekonstruksi, dan aturan adab. Logo hanya di bingkai UI, tidak pernah di dunia 3D.
- Sematan: `<iframe>` satu baris untuk situs biro yang sudah ada, dengan `frame-ancestors` dibatasi ke domain terdaftar.
- Wisaya pengaturan 4 langkah dengan pratinjau langsung. Simpan sebagai draf, lalu terbitkan. Riwayat 10 versi.
- Dasbor biro sederhana dan nyaman di HP, karena banyak pemilik biro bekerja dari HP.
- Nomor izin PPIU/PIHK bisa diisi biro dan ditampilkan sebagai "dinyatakan oleh biro", lengkap dengan tautan untuk mengecek di situs kementerian.

## Keluaran

- `apps/web/src/dasbor/*`, `apps/web/src/tenant/{resolve,theme}.ts`

## Kriteria selesai

- [ ] **AC-47.1** Dari daftar sampai situs terbit di bawah 15 menit oleh orang nonteknis.
- [ ] **AC-47.2** Warna aksen yang gagal kontras AA ditolak dengan saran warna terdekat.
- [ ] **AC-47.3** Perubahan terbit tampil di bawah 60 detik.
- [ ] **AC-47.4** Tema satu biro tidak pernah muncul di alamat biro lain (diuji dengan cache CDN aktif).

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
