---
name: kerjakan-prd
description: Mengerjakan satu PRD Makkah 1:1 dari awal sampai terbukti selesai. Pakai saat pengguna menulis /kerjakan-prd diikuti nomor, atau meminta melanjutkan PRD berikutnya.
argument-hint: "[nomor PRD, kosongkan untuk PRD berikutnya]"
---

Kerjakan PRD nomor: $ARGUMENTS

Bila nomor kosong, ambil baris pertama di `STATUS.md` yang berstatus `belum` dan semua ketergantungannya `selesai`.

1. **Baca.** Temukan `prd/*/PRD-<nomor>-*.md`. Baca seluruhnya, lalu keputusan terkait di `docs/keputusan/`. Pastikan ketergantungannya `selesai`; bila belum, sebutkan yang kurang dan berhenti.
2. **Tandai.** Ubah status menjadi `jalan`. Buat branch `prd-<nomor>-<slug>`.
3. **Rencanakan** dalam daftar tugas pendek. Setiap kriteria AC harus punya satu cara pembuktian.
4. **Bangun** irisan terkecil yang bisa dilihat atau diuji, lalu perluas. Untuk PRD bertanda ultracode, bagi hanya pekerjaan yang benar-benar terpisah, dengan folder keluaran masing-masing. Satu sesi tetap menyatukan hasil akhirnya.
5. **Buktikan.** Jalankan bagian Verifikasi. Untuk hal visual, buka PNG-nya dan nilai: skala, arah, celah, kedipan, keterbacaan. Perbaiki lalu ulangi.
6. **Tutup.** Centang AC yang terbukti di berkas PRD. Isi `STATUS.md` dengan status dan bukti singkat. AC yang butuh manusia ditulis `menunggu manusia` beserta apa yang harus dilakukan. Commit.
7. **Laporkan** maksimal 8 baris: hasil, bukti, sisa, dan PRD berikutnya.

Jangan mengerjakan PRD lain di sesi yang sama kecuali diminta.
