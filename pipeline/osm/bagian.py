"""Membaca data/osm-haram.json sebagai geometri di koordinat dunia."""

import json
import re
from pathlib import Path

import numpy as np
import shapely

from fetch import AKAR
from geo.crs import lon_lat_to_world

BERKAS = AKAR / "data" / "osm-haram.json"
MASYAIR = AKAR / "data" / "osm-masyair.json"


def angka(teks: str | None) -> float | None:
    cocok = re.match(r"\s*(-?[\d.]+)", teks or "")
    return float(cocok[1]) if cocok else None


def ke_dunia(titik) -> np.ndarray:
    lon, lat = np.array(titik, float).reshape(-1, 2).T
    x, _, z = lon_lat_to_world(lon, lat)
    return np.column_stack([x, z])


def poligon(unsur: dict) -> shapely.Geometry:
    luar = [ke_dunia(c) for c in unsur.get("luar", [])]
    dalam = [ke_dunia(c) for c in unsur.get("dalam", [])]
    tubuh = shapely.union_all([shapely.make_valid(shapely.Polygon(c)) for c in luar if len(c) > 3])
    lubang = shapely.union_all(
        [shapely.make_valid(shapely.Polygon(c)) for c in dalam if len(c) > 3]
    )
    return shapely.difference(tubuh, lubang)


def semua(berkas: Path = BERKAS) -> dict[str, dict]:
    data = json.loads(berkas.read_text(encoding="utf-8"))
    return {u["id"]: u for u in data["unsur"]}


def wilayah_haram() -> shapely.Geometry:
    """Masjidil Haram dan Abraj Al Bait."""
    daftar = json.loads((AKAR / "data" / "pengganti-landmark.json").read_text(encoding="utf-8"))
    unsur = semua()
    bagian = [poligon(unsur[i]) for l in daftar["landmark"] for i in l["osm"]]
    penuh = [
        shapely.Polygon(p.exterior)
        for p in shapely.get_parts(shapely.union_all(bagian))
        if p.geom_type == "Polygon"
    ]
    return shapely.union_all(penuh).buffer(4)


def wilayah_landmark() -> shapely.Geometry:
    """Semua tapak yang modelnya dibuat tersendiri, jadi dikeluarkan dari bangunan kota."""
    from landmarks.denah_masyair import wilayah

    return shapely.union_all([wilayah_haram(), wilayah()])
