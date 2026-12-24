# PRD-39: Layar muat dan orientasi pertama

| | |
|---|---|
| Fase | 5, Pengalaman pengguna |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-14](../../prd/2-engine/PRD-14-streaming-memori.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md) |
| Dibutuhkan oleh | [PRD-51](../../prd/7-rilis/PRD-51-pwa-luring.md) |
| Mode Claude Code | effort high |

## Tujuan

Dari klik tautan ke "saya berdiri di depan Ka'bah" secepat mungkin, lalu pengguna langsung paham cara bergerak.

## Spesifikasi

- Urutan: poster statis (gambar 60 KB dari `spawn_utama`) di bawah 1 detik; engine dan tile inti; pudar halus dari poster ke 3D pada pose kamera yang sama.
- Kemajuan memakai angka nyata dari byte, bukan animasi palsu. Bila lebih dari 10 detik, tawarkan "mode ringan".
- Orientasi maksimal 3 langkah, muncul di dalam dunia: "geser untuk menoleh", "ketuk lantai untuk berjalan", "buka peta" (langkah ketiga menyala setelah PRD-40 ada). Setiap langkah hilang setelah dilakukan. Bisa dilewati.
- Kalimat pembuka satu baris, tenang, tanpa klaim ibadah.
- Kunjungan kedua: langsung ke posisi terakhir, tanpa orientasi.
- Tautan dengan posisi di URL melewati `spawn_utama` dan memakai poster dari kategori lokasi terdekat.
- Perangkat tidak didukung: tampilkan tur gambar statis 8 titik, bukan pesan galat.

## Keluaran

- `apps/web/src/shell/{boot,poster,onboarding,fallback}.tsx`
- `scripts/buat-poster.ts` memakai harness PRD-21

## Kriteria selesai

- [ ] **AC-39.1** LCP di bawah 2,0 detik dan adegan interaktif di bawah 6 detik (median) pada HP acuan dengan 4G yang dibatasi.
- [ ] **AC-39.2** Pergantian poster ke 3D tidak bergeser lebih dari 4 piksel.
- [ ] **AC-39.3** Pengguna baru menyelesaikan orientasi di bawah 25 detik (median, minimal 5 penguji).
- [ ] **AC-39.4** WebGL dan WebGPU dimatikan: tur statis tetap berfungsi.

## Verifikasi

```bash
pnpm check && pnpm test
```

Tambahkan tes untuk setiap AC yang bisa diotomatiskan. AC yang butuh manusia ditulis di STATUS.md sebagai "menunggu manusia".
