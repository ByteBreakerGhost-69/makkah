# PRD-15: Kamera dan navigasi

| | |
|---|---|
| Fase | 2, Engine 3D |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-13](../../prd/2-engine/PRD-13-renderer-inti.md) |
| Dibutuhkan oleh | [PRD-16](../../prd/2-engine/PRD-16-tabrakan-navmesh.md), [PRD-20](../../prd/2-engine/PRD-20-audio-spasial.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md), [PRD-40](../../prd/5-pengalaman/PRD-40-peta-pencarian.md), [PRD-41](../../prd/5-pengalaman/PRD-41-hotspot-edukasi.md) |
| Mode Claude Code | effort high |

## Tujuan

Tiga cara bergerak yang langsung dimengerti orang tua yang belum pernah main game 3D.

## Spesifikasi

- **Jalan:** tinggi mata 1,60 m, kecepatan 1,4 m/s, percepat 4 m/s. WASD dan mouse di desktop; di HP, ketuk lantai untuk berjalan ke titik itu, geser untuk menoleh. Joystick hanya sebagai pilihan.
- **Terbang:** kecepatan sebanding ketinggian (5-400 m/s), batas bawah 2 m di atas tanah, batas atas 3.000 m.
- **Orbit:** memutari objek terpilih, jarak 1,2-6 kali radius objek.
- Perpindahan mode dan teleport memakai lintasan mulus 0,8-2,5 detik. Dengan `prefers-reduced-motion`, ganti dengan pudar hitam 200 ms.
- Volume terlarang dari PRD-06 diperiksa di pengendali kamera, bukan di UI, sehingga tur dan tautan langsung pun patuh.
- Volumenya ada di `data/zona-terlarang.json`, dibedakan untuk mode `jalan` dan `terbang` ([pedoman adab](../../docs/adab.md)).
- FOV 60 derajat vertikal, menyesuaikan layar potret supaya FOV horizontal tidak kurang dari 50.
- Keadaan kamera bisa ditulis ke URL: `#@lon,lat,tinggi,arah,sudut,mode`. Ini dasar tautan bagikan.
- Tombol "Kembali ke Ka'bah" selalu tersedia.

## Keluaran

- `packages/engine/src/camera/{controller,walk,fly,orbit,transition,zones,url-state}.ts`

## Kriteria selesai

- [ ] **AC-15.1** Memuat URL yang disalin mengembalikan kamera dengan galat di bawah 5 cm dan 0,1 derajat.
- [ ] **AC-15.2** 1.000 perintah acak tidak pernah menempatkan kamera di volume terlarang atau di bawah tanah.
- [ ] **AC-15.3** 4 dari 5 penguji di atas 50 tahun bisa berjalan ke titik bertanda sejauh 50 m tanpa bantuan.
- [ ] **AC-15.4** Semua gerak bisa dilakukan dengan papan ketik saja.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
