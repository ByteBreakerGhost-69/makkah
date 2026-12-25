# PRD-25: Mataf dan lantai marmer

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md), [PRD-23](../../prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md) |
| Dibutuhkan oleh | [PRD-19](../../prd/2-engine/PRD-19-kerumunan-jamaah.md), [PRD-26](../../prd/3-masjidil-haram/PRD-26-haram-lama.md) |
| Mode Claude Code | effort high |

## Tujuan

Pelataran tawaf sebagai panggung utama pengalaman.

## Spesifikasi

- Batas luar mengikuti tepi riwaq dari tapak OSM. Permukaan nyaris datar dengan kemiringan drainase 0,5% yang hanya visual.
- Setelah batas ini ada, ganti silinder `mataf-udara` di `data/zona-terlarang.json` dengan bentuk nyata, atau buktikan radius 150 m mencakup seluruh Mataf ([pedoman adab](../../docs/adab.md)).
- Lantai marmer putih: pola radial melingkari Ka'bah di dekatnya, beralih ke grid searah kiblat di luar. Ubin dibuat di shader dari koordinat polar, sehingga nat selalu tajam dan bebas pengulangan.
- Marmer memantul halus: kekasaran 0,25 saat kering, 0,08 untuk varian `basah` (setelah dibersihkan).
- Garis saf sebagai lingkaran tipis konsentris.
- Tangga dan ramp turun dari lantai dasar Haram ke Mataf dibuat dari kit PRD-22.
- Pembatas, troli kebersihan, dan galon Zamzam sebagai properti instans, bisa dimatikan.
- Titik masuk pertama pengguna (`spawn_utama`): di tepi Mataf dengan Ka'bah terlihat utuh, matahari dari samping. Cari posisi yang paling kuat komposisinya di layar potret HP.

- Terrain berada tepat di y = 0 di bawah Mataf. Turunkan atau lubangi di bawah lantai supaya kedua permukaan tidak berkedip ([keputusan 0006](../../docs/keputusan/0006-terrain.md)).

## Keluaran

- `pipeline/landmarks/mataf.py`, `packages/engine/src/materials/marble-floor.ts`
- `data/titik-muncul.json`

## Kriteria selesai

- [ ] **AC-25.1** Nat ubin tidak berkedip saat kamera bergerak pelan di ketinggian mata, dibuktikan rekaman 5 detik di harness.
- [ ] **AC-25.2** Ka'bah menempati 25-45% tinggi layar potret 390x844 di `spawn_utama`.
- [ ] **AC-25.3** Pusat pola radial berimpit dengan pusat Ka'bah, galat di bawah 2 cm.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
