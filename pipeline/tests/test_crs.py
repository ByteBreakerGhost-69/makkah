import json
import random
from pathlib import Path

import pytest
from pyproj import Geod, Proj

from geo import crs

VEKTOR = json.loads(
    (Path(__file__).resolve().parents[2] / "data" / "vektor-uji-crs.json").read_text(
        encoding="utf-8"
    )
)


def test_proyeksi_sama_dengan_berkas_vektor():
    assert crs.KERANGKA["proyeksi"] == VEKTOR["proyeksi"]
    for kunci in ("lat_0", "lon_0"):
        assert f"+{kunci}={crs.KERANGKA[kunci]} " in crs.KERANGKA["proyeksi"]


@pytest.mark.parametrize("v", VEKTOR["vektor"], ids=lambda v: v["id"])
def test_vektor_uji(v):
    x, _, z = crs.lon_lat_to_world(v["lon"], v["lat"])
    assert x == pytest.approx(v["x"], abs=VEKTOR["toleransi_m"])
    assert z == pytest.approx(v["z"], abs=VEKTOR["toleransi_m"])


def test_bolak_balik_10000_titik_di_bawah_1_mm():
    acak = random.Random(3)
    for _ in range(10_000):
        lon, lat = acak.uniform(39.70, 40.02), acak.uniform(21.30, 21.52)
        x, y, z = crs.lon_lat_to_world(lon, lat, 12.5)
        x2, y2, z2 = crs.lon_lat_to_world(*crs.world_to_lon_lat(x, y, z))
        assert max(abs(x2 - x), abs(y2 - y), abs(z2 - z)) < 1e-3


def test_skala_satu_banding_satu():
    """Jarak di dunia dibanding jarak geodesik WGS84. UTM 37N meleset ratusan ppm."""
    geod, utm = Geod(ellps="WGS84"), Proj("+proj=utm +zone=37 +ellps=WGS84")
    for lon, lat in [(39.70, 21.42), (40.02, 21.42), (39.83, 21.30), (40.02, 21.52)]:
        lon2, lat2 = lon + 0.001, lat + 0.001
        nyata = geod.inv(lon, lat, lon2, lat2)[2]

        def ppm(titik_a, titik_b, nyata=nyata):
            dx, dy = titik_b[0] - titik_a[0], titik_b[-1] - titik_a[-1]
            return ((dx * dx + dy * dy) ** 0.5 / nyata - 1) * 1e6

        assert abs(ppm(crs.lon_lat_to_world(lon, lat), crs.lon_lat_to_world(lon2, lat2))) < 6
        assert abs(ppm(utm(lon, lat), utm(lon2, lat2))) > 200


def test_elevasi_menolak_bila_mataf_belum_diisi():
    with pytest.raises(ValueError, match="PRD-07"):
        crs.elevation_to_world_y(300, mataf=None)
    assert crs.elevation_to_world_y(310, mataf=300) == 10
