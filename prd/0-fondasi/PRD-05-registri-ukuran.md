# PRD-05: Registri ukuran landmark

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-03](../../prd/0-fondasi/PRD-03-sistem-koordinat.md), [PRD-04](../../prd/0-fondasi/PRD-04-registri-data-lisensi.md) |
| Dibutuhkan oleh | [PRD-12](../../prd/1-data-kota/PRD-12-qa-akurasi.md), [PRD-22](../../prd/3-masjidil-haram/PRD-22-kit-arsitektur.md), [PRD-40](../../prd/5-pengalaman/PRD-40-peta-pencarian.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Satu berkas yang menjadi sumber kebenaran semua dimensi landmark. Skrip model membaca angka dari sini, sehingga koreksi ukuran cukup dilakukan di satu tempat.

## Spesifikasi

- `data/ukuran.json` sudah berisi angka awal hasil riset. Status tiap angka: `bersumber`, `konflik`, atau `perlu_verifikasi`.
- Status `konflik` tetap tingkat A tetapi wajib menampilkan nilai lainnya; `perlu_verifikasi` bertingkat C dan angkanya tidak tampil ([keputusan 0001](../../docs/keputusan/0001-arti-satu-banding-satu.md)).
- **Konflik yang sudah diketahui dan harus diputuskan di sini:**
  - Tinggi Ka'bah: 13,1 m (Wikipedia) lawan 15 m (IIS, Smarthistory). Nilai kerja 13,1 m.
  - Panjang Mas'a: 375 m (Saudipedia) lawan sekitar 394,5 m (turunan dari 2.761,5 m per tujuh lintasan, situs PEP Saudi) lawan 450 m (Wikipedia). Nilai kerja 394,5 m antar titik balik.
  - Dinding Hijr Ismail: tinggi 1,32 m lawan 0,90 m; tebal 0,90 m lawan 1,5 m.
  - Tinggi menara Masjidil Haram: 139 m di Wikipedia, sedangkan menara lama lazim disebut 89 m. Kemungkinan dua generasi menara yang berbeda.
- **Penamaan sudut Ka'bah berbeda antar sumber.** Tabel Saudipedia menyebut "Levantine" untuk sudut di ujung sisi pintu, yang lazim disebut Rukun Iraqi, dan "Western" untuk Rukun Syami. ID kode mengikuti istilah Indonesia: `hajar_aswad`, `iraqi`, `syami`, `yamani`.
- Untuk setiap angka `konflik` dan `perlu_verifikasi`, jalankan pencarian sumber terpisah: minimal dua sumber independen, utamakan otoritas Saudi, jurnal, dan dokumen kontraktor.
- Pembaca bertipe: `ukuran('kaaba.tinggi')` di TypeScript dan Python. ID yang tidak ada membuat build gagal.

## Keluaran

- `data/ukuran.json` tervalidasi Zod, `packages/shared/src/ukuran.ts`, `pipeline/ukuran.py`
- `docs/ukuran-konflik.md`: satu paragraf per konflik beserta alasan pilihan

## Kriteria selesai

- [ ] **AC-05.1** Tidak ada angka `bersumber` tanpa URL.
- [ ] **AC-05.2** Semua konflik di atas punya nilai kerja dan alasan.
- [ ] **AC-05.3** Segi empat Ka'bah dari empat sisi menutup dengan galat di bawah 1 cm, dan semua sudutnya antara 88 dan 93 derajat.
- [ ] **AC-05.4** Mengubah satu nilai di JSON mengubah hasil pembaca TypeScript dan Python tanpa menyunting kode.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
