"""Membangun terrain dari awal sampai GLB. Pakai: python -m terrain.build --bbox makkah"""

import argparse
import json
import time

import numpy as np
import shapely

from geo.crs import elevation_to_world_y
from terrain import detail, mask, mesh, qa
from terrain.fetch import KELUARAN, Dem, dem_asli
from terrain.koreksi import koreksi
from terrain.wilayah import SPASI_M, X0, Z0

BAWAH_LANTAI_M = 0.45
"""Terrain diturunkan sekian di bawah marmer supaya kedua permukaan tidak berkedip."""
PERALIHAN_M = 90


def ratakan(y: np.ndarray) -> np.ndarray:
    """Tanah di bawah landmark dibuat datar, lalu menyatu dengan tanah di luarnya."""
    from landmarks import denah_masyair
    from landmarks.denah import kawasan_datar

    hasil = _ratakan(y, kawasan_datar(), -BAWAH_LANTAI_M, PERALIHAN_M)
    for _, tapak, peralihan in denah_masyair.datar():
        titik = shapely.get_coordinates(shapely.segmentize(tapak, SPASI_M))
        k = np.rint((titik[:, 0] - X0) / SPASI_M).astype(int)
        b = np.rint((titik[:, 1] - Z0) / SPASI_M).astype(int)
        hasil = _ratakan(hasil, tapak, float(np.median(y[b, k])), peralihan)
    return denah_masyair.gali_bukit(hasil)


def _ratakan(y: np.ndarray, datar: shapely.Geometry, tinggi: float, peralihan: float) -> np.ndarray:
    x0, z0, x1, z1 = datar.buffer(peralihan + 20).bounds
    k0, k1 = int((x0 - X0) / SPASI_M), int((x1 - X0) / SPASI_M) + 1
    b0, b1 = int((z0 - Z0) / SPASI_M), int((z1 - Z0) / SPASI_M) + 1
    xx, zz = np.meshgrid(X0 + np.arange(k0, k1) * SPASI_M, Z0 + np.arange(b0, b1) * SPASI_M)
    jarak = shapely.distance(datar, shapely.points(xx.ravel(), zz.ravel())).reshape(xx.shape)
    # Satu sel penuh di luar tepi ikut diturunkan, karena mesh menarik garis lurus antar titik.
    t = np.clip((jarak - SPASI_M) / peralihan, 0, 1)
    t = t * t * (3 - 2 * t)
    hasil = y.copy()
    potong = hasil[b0:b1, k0:k1]
    potong[:] = tinggi * (1 - t) + potong * t
    return hasil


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
    np.save(KELUARAN / "kisi-asli.npy", y)
    y = ratakan(y)
    np.save(KELUARAN / "kisi.npy", y)
    lapor("kisi 8,5 m dan detail selesai")
    laporan = mesh.bangun(y, KELUARAN / "terrain")
    lapor(f"{sum(t['petak'] for t in laporan['tingkat'])} petak ditulis")

    laporan |= qa.angka(k, mask.ke_dunia(tapak))
    (KELUARAN / "terrain.json").write_text(json.dumps(laporan, indent=2) + "\n", encoding="utf-8")
    qa.halaman(k, laporan)
    lapor("docs/qa/terrain.html ditulis")


if __name__ == "__main__":
    main()
