# PRD-54: Analitik dan observabilitas

| | |
|---|---|
| Fase | 7, Rilis |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md), [PRD-52](../../prd/7-rilis/PRD-52-cdn-deploy.md) |
| Dibutuhkan oleh | [PRD-55](../../prd/7-rilis/PRD-55-gate-rilis.md) |
| Mode Claude Code | effort high |

## Tujuan

Mengetahui apa yang rusak dan apa yang disukai pengguna, tanpa melacak pribadi mereka.

## Spesifikasi

- Peristiwa inti (maks 20 jenis): `muat_mulai`, `adegan_siap`, `mode_ganti`, `hotspot_buka`, `tur_mulai`, `tur_selesai`, `teleport`, `kualitas_turun`, `konteks_hilang`, `paket_lihat`, `wa_klik`, dan lainnya di `packages/shared/src/events.ts` bertipe.
- Tanpa cookie pelacak dan tanpa sidik jari perangkat. ID sesi acak, hidup selama tab terbuka.
- Telemetri performa: sampel 10% sesi mengirim p50/p95 frame, kelas GPU, tingkat kualitas, memori, dan waktu muat.
- Galat klien dengan source map yang tidak dipublikasikan. Kelompokkan berdasarkan perangkat dan GPU, karena bug grafis biasanya khusus GPU tertentu.
- Dasbor internal: corong muat ke adegan ke tur ke WhatsApp; peta panas lokasi (sel 20 m); FPS per kelas perangkat.
- Alarm: kenaikan galat 3 kali lipat, p95 muat di atas 12 detik, API galat di atas 2%.

## Keluaran

- `packages/shared/src/events.ts`, `apps/api/src/ingest.ts`, `apps/web/src/internal/dasbor.tsx`

## Kriteria selesai

- [ ] **AC-54.1** Peristiwa di luar skema ditolak saat kompilasi dan saat diterima server.
- [ ] **AC-54.2** Pemblokir iklan atau kegagalan analitik tidak memengaruhi aplikasi.
- [ ] **AC-54.3** Dalam 5 menit setelah galat buatan di staging, alarm terkirim.
- [ ] **AC-54.4** Beban analitik di bawah 5 KB gzip dan 0 ms di jalur render.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
