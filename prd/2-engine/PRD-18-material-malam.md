# PRD-18: Material fisik dan pencahayaan malam

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-10](../../prd/1-data-kota/PRD-10-fasad-prosedural.md), [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md), [PRD-17](../../prd/2-engine/PRD-17-langit-matahari.md), [PRD-26](../../prd/3-masjidil-haram/PRD-26-haram-lama.md) |
| Dibutuhkan oleh | tidak ada |
| Mode Claude Code | effort high |

## Tujuan

Marmer, granit, emas, dan ribuan lampu terlihat meyakinkan dalam anggaran HP.

## Spesifikasi

- Pustaka 24 material PBR dengan tekstur ubin buatan sendiri atau CC0: marmer putih pelataran, granit abu, kiswah, emas, perunggu, kayu, kaca hotel, beton, aspal, pasir, batu gunung, karpet, dan lainnya. Setiap tekstur terdaftar di PRD-04.
- Tekstur 1024 untuk landmark dekat dan 512 untuk lainnya, dalam KTX2. Variasi skala besar lewat noise untuk menutup pengulangan.
- Material khusus ditulis dengan TSL, tanpa `onBeforeCompile` atau `ShaderMaterial`. KTX2 di WebGPU belum diuji di spike, jadi buktikan lebih dulu di sini ([keputusan 0002](../../docs/keputusan/0002-renderer.md)).
- **Malam tanpa ribuan lampu dinamis:** lampu jalan dan jendela memakai emisif; Haram memakai lightmap terpanggang di Blender Cycles; maksimal 4 lampu dinamis di HP dan 16 di desktop.
- Jendela gedung menyala menurut seed dan jam: 70% pukul 20.00, 25% pukul 02.00.
- Pantulan: probe kubus statis di 6 titik Haram. SSR hanya di Ultra.
- Mode siang dan malam memakai dua lightmap dan dicampur saat senja (matahari antara +6 dan -8 derajat).

## Keluaran

- `packages/engine/src/materials/library.ts`, `pipeline/textures/*`, `pipeline/bake/haram.py`
- Halaman `apps/web/lab/material`

## Kriteria selesai

- [ ] **AC-18.1** Tidak ada perbedaan warna lebih dari delta E 5 antara material di lab dan di adegan pada cahaya yang sama.
- [ ] **AC-18.2** Adegan malam di Mataf memenuhi target FPS tiap tingkat kualitas.
- [ ] **AC-18.3** Total tekstur landmark Haram di bawah 90 MB memori GPU di tingkat Sedang.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
