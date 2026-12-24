# PRD-22: Kit parametrik arsitektur Haram

| | |
|---|---|
| Fase | 3, Masjidil Haram dan sekitarnya |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), [PRD-05](../../prd/0-fondasi/PRD-05-registri-ukuran.md), [PRD-21](../../prd/2-engine/PRD-21-harness-visual.md) |
| Dibutuhkan oleh | [PRD-23](../../prd/3-masjidil-haram/PRD-23-kaabah-kiswah.md), [PRD-25](../../prd/3-masjidil-haram/PRD-25-mataf.md), [PRD-29](../../prd/3-masjidil-haram/PRD-29-menara-gerbang.md), [PRD-30](../../prd/3-masjidil-haram/PRD-30-abraj-al-bait.md), [PRD-32](../../prd/4-masyair-kota/PRD-32-mina-tenda.md), [PRD-33](../../prd/4-masyair-kota/PRD-33-jamarat.md), [PRD-35](../../prd/4-masyair-kota/PRD-35-arafah.md), [PRD-36](../../prd/4-masyair-kota/PRD-36-situs-sejarah.md) |
| Mode Claude Code | effort high + ultracode |

## Tujuan

Elemen berulang dibuat sekali secara parametrik, lalu dipakai di semua bagian Haram, Namirah, dan masjid lain.

## Spesifikasi

- Modul Python `pipeline/kit/` di atas Blender headless. Setiap elemen adalah fungsi murni: parameter masuk, mesh bersih keluar.
- Jalankan Blender 5.2 LTS sebagai program lewat variabel `BLENDER`, urutkan mesh setelah boolean, dan kelompokkan instans di bawah satu Empty ([keputusan 0004](../../docs/keputusan/0004-pipeline-landmark.md)).
- Elemen: lengkungan (runcing, tapal kuda, setengah lingkaran), kolom Utsmani dan kolom modern, kepala kolom, langit-langit kaset, kubah berusuk, menara bersegmen, mashrabiya, balustrade, pintu gerbang, tangga, eskalator, lampu gantung, ubin lantai, rak Al-Qur'an, galon Zamzam.
- Setiap elemen punya LOD 0/1/2 dengan anggaran segitiga di tabel `kit/anggaran.json`. Contoh kolom: 1.200 / 300 / 40.
- Pola geometris Islam dibuat dari konstruksi garis (bintang 8, 12, 16), dipanggang ke normal map, bukan geometri.
- Keluaran memakai instans (`EXT_mesh_gpu_instancing`) sehingga ribuan kolom hanya beberapa draw call.
- UV dalam skala meter dan kepadatan teksel seragam 512 piksel per meter di LOD 0.

## Keluaran

- `pipeline/kit/*.py`, `pipeline/kit/tests/`, `pipeline/out/kit/*.glb`
- Halaman `apps/web/lab/kit` dengan penggeser parameter LOD

## Kriteria selesai

- [ ] **AC-22.1** Semua GLB lolos glTF Validator tanpa error.
- [ ] **AC-22.2** Tidak ada tepi non-manifold atau normal terbalik (diperiksa otomatis).
- [ ] **AC-22.3** Setiap LOD berada di bawah anggaran segitiganya.
- [ ] **AC-22.4** Parameter ekstrem (tinggi kali 0,5 dan kali 2) tidak merusak bentuk.

## Verifikasi

```bash
uv run --directory pipeline pytest kit/tests
pnpm data build kit
```
