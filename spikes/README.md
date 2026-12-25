# Spike PRD-02

Kode uji untuk keputusan [0002](../docs/keputusan/0002-renderer.md), [0003](../docs/keputusan/0003-depth.md), dan [0004](../docs/keputusan/0004-pipeline-landmark.md). Bukan kode produksi.

Di Windows, atur `PW_CHANNEL=msedge` untuk memakai Edge yang terpasang. Hasil masuk ke `keluaran/` dan tidak ikut git.

```bash
node spikes/ukur.js "webgpu-tiles?renderer=webgpu&uji=fps&kedalaman=terbalik"
node spikes/ukur.js "depth?renderer=webgpu&mode=terbalik"
node spikes/ukur.js "presisi?renderer=webgpu"   # PRD-03, getaran di tepi cakupan
node spikes/ukur.js "terrain?renderer=webgpu"   # PRD-07, celah antar petak; tambah rok=0 untuk pembanding
node spikes/banding.js          # setelah uji=gambar untuk webgl dan webgpu
blender --background --factory-startup --python spikes/bpy-arch/lengkungan.py -- spikes/bpy-arch/keluaran
node spikes/bpy-arch/validasi.js
```

- `renderer`: `webgl`, `webgpu`, atau `webgpu-gl` (jalur cadangan WebGL 2)
- `uji`: `gambar`, `fps`, `memori`, atau `pudar` (tambahkan `shader=tsl` untuk versi WebGPU)
- `kedalaman` dan `mode`: `biasa`, `log`, `terbalik`, atau `terbalik-float` (khusus `webgl`)
