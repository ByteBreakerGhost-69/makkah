# 0004: Landmark dibuat dengan Blender headless

| | |
|---|---|
| Status | diterima |
| Tanggal | 2026-12-24 |
| Asal | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), asumsi 3 |
| Berdampak ke | PRD-11, PRD-22, dan semua PRD landmark |

## Hasil

**Asumsi 3: LULUS.** Satu modul lengkungan runcing dibuat dari parameter dengan boolean, lalu diekspor ke GLB. FPS tidak berlaku di sini; yang diukur waktu bangun dan mutu mesh.

## Keputusan

- Semua landmark dibuat oleh skrip Python di Blender 5.2 LTS, dijalankan sebagai program: `blender --background --factory-startup --python-exit-code 1 --python skrip.py`. Paket `bpy` dari PyPI tidak dipakai, supaya versi Python pipeline tidak terikat pada Python 3.13 milik Blender.
- Jalur program diambil dari variabel `BLENDER`, karena di Windows Blender tidak ada di PATH.
- Boolean memakai solver `EXACT`, lalu **mesh wajib diurutkan ulang** sebelum triangulasi (`urutkan()` di `spikes/bpy-arch/lengkungan.py`).

## Angka

GLB diperiksa dengan `gltf-validator` 2.0.0-dev.3.10. Ukuran modul hanya parameter uji, bukan ukuran Masjidil Haram.

| Varian | Segitiga | Bangun (ms) | GLB (KB) | Tepi non-manifold | Validator |
|---|---|---|---|---|---|
| dasar | 432 | 216 | 24 | 0 | 0 galat |
| setengah lingkaran | 432 | 202 | 24 | 0 | 0 galat |
| pendek (4,2 m) | 432 | 257 | 24 | 0 | 0 galat |
| tinggi (12 m) | 432 | 212 | 24 | 0 | 0 galat |
| LOD 1 | 144 | 103 | 9 | 0 | 0 galat |

Volume semua varian positif, jadi arah normalnya keluar.

![Lengkungan uji](gambar/0004-lengkungan.jpg)

## Temuan untuk PRD lain

- **Hasil boolean tidak deterministik.** Simpulnya identik tetapi urutan mukanya berubah tiap kali jalan, sehingga hash GLB berbeda. Setelah diurutkan, empat build berturut-turut identik. Tanpa ini AC-11.4 gagal.
- **Meshopt** bisa langsung dari Blender (`export_meshopt_compression_enable`): 27,2 KB menjadi 14,8 KB.
- **Instans** (`export_gpu_instances`) hanya berlaku untuk objek yang menjadi anak satu Empty. Dengan begitu 50 modul menjadi satu node, dan bersama meshopt totalnya 13,5 KB. Validator belum memeriksa isi kedua ekstensi ini.
