# PRD-52: CDN, deploy, dan lingkungan

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-01](../../prd/0-fondasi/PRD-01-fondasi-monorepo.md), [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md) |
| Dibutuhkan oleh | [PRD-54](../../prd/7-rilis/PRD-54-analitik-observabilitas.md), [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md), [PRD-56](../../prd/7-rilis/PRD-56-portofolio-seo.md) |
| Mode Claude Code | effort high |

## Tujuan

Rilis satu perintah, tile murah untuk dialirkan, dan bisa mundur dalam satu menit.

## Spesifikasi

- Lingkungan publik dibangun dengan `pnpm build:produksi`. `pnpm build` menerima konten draf, jadi hanya untuk pratinjau tertutup ([pedoman adab](../../docs/adab.md)).
- Aplikasi web statis di CDN; tile di penyimpanan objek tanpa biaya egress (misalnya Cloudflare R2) di balik domain CDN; API di platform edge atau serverless.
- Tiga lingkungan: `pratinjau` (tiap PR), `staging`, `produksi`.
- Tile: nama berhash, `Cache-Control: public, max-age=31536000, immutable`. `tileset.json` dirujuk lewat berkas `rilis.json` kecil dengan cache 60 detik. Rilis atau mundur berarti mengganti satu penunjuk.
- Unggah tile bersifat inkremental: hanya hash yang belum ada.
- CORS, HTTP/3, dan Brotli untuk JSON. GLB yang sudah terkompresi tidak dikompres ulang.
- Uji latensi dari Indonesia dan Arab Saudi, karena dua wilayah ini pengguna utamanya.
- Rahasia di pengelola rahasia platform. `.env.example` lengkap, `.env` tidak pernah masuk git.
- Perkiraan biaya ditulis di `docs/biaya.md`: penyimpanan, permintaan, dan skenario 1 ribu, 10 ribu, dan 100 ribu kunjungan per bulan, dengan harga resmi pada tanggal dicek.

## Keluaran

- `infra/*`, `scripts/{rilis,mundur}.ts`, `.github/workflows/deploy.yml`, `docs/biaya.md`

## Kriteria selesai

- [ ] **AC-52.1** `pnpm rilis staging` dari clone bersih berhasil tanpa langkah manual selain rahasia.
- [ ] **AC-52.2** Mundur ke rilis sebelumnya selesai di bawah 60 detik.
- [ ] **AC-52.3** Hit ratio CDN untuk tile di atas 95% pada uji beban ulang.
- [ ] **AC-52.4** PR pratinjau punya URL yang bisa dibuka di HP.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
