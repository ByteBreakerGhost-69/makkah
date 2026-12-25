# PRD-28: Mas'a, Safa, dan Marwah

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Tidak |
| Bergantung pada | [PRD-26](../../prd/3-masjidil-haram/PRD-26-haram-lama.md) |
| Dibutuhkan oleh | [PRD-16](../../prd/2-engine/PRD-16-tabrakan-navmesh.md) |
| Mode Claude Code | effort high |

## Tujuan

Lorong sa'i dengan panjang yang benar, supaya jamaah merasakan jarak sebenarnya.

## Spesifikasi

- Lebar 40 m, empat lantai. Jarak antar titik balik memakai nilai kerja PRD-05 (394,5 m), sedangkan jarak antar bukit 375 m ada di `masaa.jarak_bukit` ([alasan](../../docs/ukuran-konflik.md)).
- Safa di ujung selatan dan Marwah di ujung utara. Batu bukit yang tersisa ditampilkan di balik pembatas kaca pada kedua ujung.
- **Penanda lampu hijau** sepanjang sekitar 55 m, tempat jamaah pria berlari kecil. Posisinya `perlu_verifikasi`.
- Dua arah terpisah oleh jalur tengah untuk kursi roda dan skuter listrik.
- Langit-langit tinggi, lampu putih, lantai marmer, kipas dan AC di sisi lorong, pintu keluar bernama.
- Fitur jarak: saat berjalan di sini, UI menampilkan "142 m dari Safa" dan jumlah lintasan sebagai informasi, tanpa ucapan selamat atau nilai.
- Pakai instans per modul 12 m sehingga seluruh lorong hanya belasan draw call.

## Keluaran

- `pipeline/landmarks/masaa.py`, GLB, dan pose uji `masaa-safa`, `masaa-hijau`, `masaa-marwah`

## Kriteria selesai

- [ ] **AC-28.1** Jarak jalan antar titik balik terukur sama dengan registri, galat di bawah 0,5%.
- [ ] **AC-28.2** Berjalan normal 1,4 m/s menempuh satu lintasan dalam 4 menit 42 detik, toleransi 10 detik.
- [ ] **AC-28.3** Penghitung lintasan benar walau pengguna berbalik di tengah.
- [ ] **AC-28.4** Urutan satu lintasan dihitung Safa ke Marwah = 1 dan Marwah ke Safa = 2.

## Verifikasi

```bash
pnpm check && pnpm test
pnpm visual
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
