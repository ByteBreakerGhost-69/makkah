"""Menyusun DEM tanah dari DEM permukaan: masker, isi, jepit, haluskan."""

import json
from dataclasses import dataclass

import numpy as np
from rasterio.transform import rowcol

from fetch import AKAR
from geo.crs import KERANGKA
from terrain import fill, mask
from terrain.fetch import Dem

RADIUS_MATAF_M = 90
"""Termasuk satu sel cadangan di luar Mataf, karena mesh diinterpolasi antar sel."""


@dataclass
class Koreksi:
    asli: Dem
    tanah: Dem
    masker: np.ndarray
    haram: np.ndarray


def titik_kontrol(dem: Dem) -> tuple[np.ndarray, np.ndarray]:
    """Nomor sel dan elevasi tiap titik di data/titik-elevasi.geojson."""
    data = json.loads((AKAR / "data" / "titik-elevasi.geojson").read_text(encoding="utf-8"))
    lon, lat = zip(*(f["geometry"]["coordinates"] for f in data["features"]), strict=True)
    baris, kolom = rowcol(dem.transform, lon, lat)
    baris, kolom = np.array(baris), np.array(kolom)
    elevasi = np.array([f["properties"]["elevasi_m"] for f in data["features"]])
    m, n = dem.tinggi.shape
    ada = (baris >= 0) & (baris < m) & (kolom >= 0) & (kolom < n)
    return np.ravel_multi_index((baris[ada], kolom[ada]), dem.tinggi.shape), elevasi[ada]


def koreksi(asli: Dem, tapak: np.ndarray, tinggi_m: np.ndarray) -> Koreksi:
    h = asli.tinggi
    haram = mask.masker_haram(asli)
    g = mask.gedung(asli, tapak, tinggi_m)
    masker = g.dekat | haram
    calon = np.flatnonzero(fill.calon_tanah(h, g.dekat & ~haram, g.tinggi))
    isian = fill.isi(
        h,
        masker,
        asli.ukuran_sel_m(),
        [
            (calon, h.ravel()[calon], fill.BOBOT_JALAN),
            (*titik_kontrol(asli), fill.BOBOT_TITIK_KONTROL),
        ],
    )
    # Di kawasan Haram hanya titik kontrol yang berlaku.
    isian = np.where(masker & ~haram, fill.jepit(isian, h, g.tutupan, g.tinggi), isian)
    tanah = fill.haluskan(isian, masker).astype(np.float32)
    # Mataf dibuat tepat datar, supaya y = 0 berlaku di seluruh lantainya.
    x, z = asli.dunia()
    tanah[np.hypot(x, z) <= RADIUS_MATAF_M] = KERANGKA["mataf_elevasi_m"]
    return Koreksi(asli, Dem(tanah, asli.transform), masker, haram)
