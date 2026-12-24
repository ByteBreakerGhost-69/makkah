# PRD-16: Tabrakan dan navmesh

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md), [PRD-15](../../prd/2-engine/PRD-15-kamera-navigasi.md), [PRD-28](../../prd/3-masjidil-haram/PRD-28-masaa.md) |
| Dibutuhkan oleh | [PRD-19](../../prd/2-engine/PRD-19-kerumunan-jamaah.md), [PRD-31](../../prd/3-masjidil-haram/PRD-31-kawasan-sekitar.md) |
| Mode Claude Code | effort high |

## Tujuan

Pejalan tidak menembus dinding, bisa naik tangga dan ramp, dan sistem lain punya peta area yang bisa dilalui.

## Spesifikasi

- Tabrakan pejalan: kapsul radius 0,3 m dan tinggi 1,7 m melawan BVH (`three-mesh-bvh`), langkah naik maksimal 0,25 m, lereng maksimal 35 derajat.
- Mesh tabrakan terpisah dan sederhana untuk landmark (`*_col.glb`, maksimal 5% segitiga visual). Bangunan umum memakai prisma tapak.
- Navmesh dibuat luring dengan `recast-navigation`, sel 0,2 m, hanya untuk: Haram semua lantai, pelataran, Jamarat, inti Mina, Muzdalifah, sekitar Jabal ar-Rahmah. Area yang landmarknya belum jadi ditambahkan belakangan lewat konfigurasi. Di luar itu pakai tinggi terrain.
- Lantai bertingkat dihubungkan lewat tangga, eskalator, dan ramp dengan penanda `off-mesh link`.
- Mataf punya navmesh berlabel `mataf`, sisi dalam Hijr Ismail berlabel `hijr`. Dipakai tur untuk menjelaskan bahwa tawaf dilakukan di luar Hijr.
- Ketuk-untuk-berjalan memakai rute navmesh dengan garis penunjuk lembut di lantai.

## Keluaran

- `packages/engine/src/physics/{capsule,collider-store}.ts`, `packages/engine/src/nav/*`
- `pipeline/nav/build.ts`, `pipeline/out/nav/*.bin`

## Kriteria selesai

- [ ] **AC-16.1** Bot acak 30 menit di Haram: 0 tembus dinding dan 0 jatuh ke luar dunia.
- [ ] **AC-16.2** Rute dari pelataran luar ke Mataf, lalu ke lantai atas Mas'a, ditemukan dan bisa dijalani.
- [ ] **AC-16.3** Biaya tabrakan di bawah 0,5 ms per frame di HP acuan.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
