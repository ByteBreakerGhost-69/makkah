"""Membangun terrain dari awal sampai GLB. Pakai: python -m terrain.build --bbox makkah"""

import argparse
import json
import time

import numpy as np

from geo.crs import elevation_to_world_y
from terrain import detail, mask, mesh, qa
from terrain.fetch import KELUARAN, Dem, dem_asli
from terrain.koreksi import koreksi


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bbox", choices=["makkah"], default="makkah")
    parser.parse_args()
    mulai = time.perf_counter()

    def lapor(teks: str) -> None:
        print(f"{time.perf_counter() - mulai:6.1f} s  {teks}", flush=True)

    tapak, tinggi_m = mask.tapak_bangunan()
    lapor(f"{len(tapak)} tapak bangunan")
    k = koreksi(dem_asli(), tapak, tinggi_m)
    k.asli.simpan(KELUARAN / "dem_asli.tif")
    k.tanah.simpan(KELUARAN / "dem_koreksi.tif")
    Dem(k.masker, k.asli.transform).simpan(KELUARAN / "masker.tif")
    lapor(f"DEM dikoreksi, {k.masker.mean():.0%} sel terisi")

    y = elevation_to_world_y(k.tanah.di_kisi()).astype(np.float32)
    y += detail.noise(y, mask.jalan_dan_gedung(tapak))
    lapor("kisi 8,5 m dan detail selesai")
    laporan = mesh.bangun(y, KELUARAN / "terrain")
    lapor(f"{sum(t['petak'] for t in laporan['tingkat'])} petak ditulis")

    laporan |= qa.angka(k, mask.ke_dunia(tapak))
    (KELUARAN / "terrain.json").write_text(json.dumps(laporan, indent=2) + "\n", encoding="utf-8")
    qa.halaman(k, laporan)
    lapor("docs/qa/terrain.html ditulis")


if __name__ == "__main__":
    main()
