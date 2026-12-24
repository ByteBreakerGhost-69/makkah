"""Kerangka koordinat proyek, sama dengan packages/geo. x = timur, y = atas, z = selatan, meter.

Menerima angka tunggal maupun larik numpy.
"""

import json
from pathlib import Path

from pyproj import Proj

KERANGKA = json.loads(
    (Path(__file__).resolve().parents[2] / "data" / "kerangka.json").read_text(encoding="utf-8")
)
PROYEKSI = Proj(KERANGKA["proyeksi"])

MATAF_ELEVATION_M: float | None = KERANGKA["mataf_elevasi_m"]
"""Elevasi lantai Mataf di datum EGM2008. None sampai PRD-07 mengisinya."""


def lon_lat_to_world(lon, lat, h=0.0):
    """`h` adalah tinggi di atas lantai Mataf."""
    timur, utara = PROYEKSI(lon, lat)
    return timur, h, -utara


def world_to_lon_lat(x, y, z):
    lon, lat = PROYEKSI(x, -z, inverse=True)
    return lon, lat, y


def elevation_to_world_y(elevasi, mataf: float | None = MATAF_ELEVATION_M):
    """Mengubah elevasi EGM2008 dari DEM menjadi y dunia."""
    if mataf is None:
        raise ValueError("mataf_elevasi_m di data/kerangka.json belum diisi (PRD-07)")
    return elevasi - mataf
