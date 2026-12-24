# PRD-36: Situs bersejarah kota

| | |
|---|---|
| Fase | 4, Masyair dan situs kota |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-07](../../prd/1-data-kota/PRD-07-terrain-dem.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md) |
| Dibutuhkan oleh | [PRD-42](../../prd/5-pengalaman/PRD-42-tur-terpandu.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Tempat ziarah yang biasa masuk paket city tour, sehingga tur virtual sejalan dengan itinerari travel.

## Spesifikasi

- Delapan situs: Jabal Nur dan Gua Hira, Jabal Tsur, Masjid Aisyah (Tan'im), Jannatul Mu'alla, Masjid Jin, Masjid Al-Bai'ah, Masjid Ji'ranah, dan lokasi yang disebut tempat kelahiran Nabi (kini perpustakaan). Ji'ranah dan titik di luar kotak cakupan cukup berupa panel info.
- Masing-masing punya: massa bangunan atau bentuk alam, satu titik pandang terbaik, dan 1-3 hotspot.
- Jabal Nur: jalur tangga sampai puncak dan ruang depan Gua Hira. Bentuk gua tingkat C, ukuran bersumber bila ada.
- **Bedakan tegas** antara riwayat yang kuat, riwayat masyhur, dan tradisi setempat. Setiap klaim sejarah memakai label ini dan sumbernya.
- Tidak menampilkan makam individu secara menonjol dan tidak menyarankan praktik tertentu di sana.
- Satu subagen per situs cocok untuk riset. Penulisan akhir disatukan oleh satu sesi supaya nadanya sama.

## Keluaran

- `pipeline/landmarks/situs/*.py`, `packages/content/situs/*.json`

## Kriteria selesai

- [ ] **AC-36.1** Setiap situs punya koordinat bersumber dan minimal dua rujukan sejarah.
- [ ] **AC-36.2** Semua klaim memiliki label kekuatan riwayat.
- [ ] **AC-36.3** Tangga Jabal Nur bisa dijalani dari kaki sampai puncak.
- [ ] **AC-36.4** Semua teks berstatus `ditinjau` oleh peninjau manusia.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
