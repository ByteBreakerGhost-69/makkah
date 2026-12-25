"""Sel DEM yang tingginya tercemar gedung, dan kisi jalan serta gedung untuk noise."""

import json
from dataclasses import dataclass

import duckdb
import numpy as np
import shapely
from rasterio import Affine
from rasterio.features import rasterize
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter

from buildings import extract
from fetch import AKAR
from geo.crs import lon_lat_to_world
from terrain.fetch import Dem
from terrain.wilayah import SEL, SPASI_M, X0, Z0

JARAK_GEDUNG_M = 45
GEDUNG_TINGGI_M = 25
TINGGI_LANTAI_M = 3.2
"""Sama dengan aturan PRD-08."""
PERHALUS = 4
"""Tapak digambar di kisi empat kali lebih rapat, sekitar 7,5 m, sebelum jaraknya diukur."""

SETENGAH_LEBAR_JALAN_M = {
    "motorway": 16,
    "trunk": 14,
    "primary": 11,
    "secondary": 9,
    "tertiary": 7,
}
SETENGAH_LEBAR_LAIN_M = 5
"""Hanya untuk mematikan noise, bukan lebar jalan. Lebar jalan ditentukan PRD-09."""


def baca_overture(tema: str, kolom: str, syarat: str = "true") -> tuple[list[tuple], np.ndarray]:
    berkas = extract.ambil(tema).as_posix()
    baris = duckdb.sql(f"SELECT {kolom}, wkb FROM '{berkas}' WHERE {syarat} ORDER BY id").fetchall()
    return [b[:-1] for b in baris], shapely.from_wkb([b[-1] for b in baris])


def poligon_geojson(nama: str) -> list:
    data = json.loads((AKAR / "data" / nama).read_text(encoding="utf-8"))
    return [shapely.geometry.shape(f["geometry"]) for f in data["features"]]


def ke_dunia(geometri: np.ndarray) -> np.ndarray:
    """Koordinat (x, z) dunia."""

    def ubah(titik):
        x, _, z = lon_lat_to_world(titik[:, 0], titik[:, 1])
        return np.column_stack([x, z])

    return shapely.transform(geometri, ubah)


def jarak_terbatas(benar: np.ndarray, sel_m: tuple[float, float], maks: float) -> np.ndarray:
    """Jarak ke sel benar terdekat, dipotong di `maks`. Dihitung per lajur supaya hemat memori."""
    bantal = int(np.ceil(maks / sel_m[0])) + 1
    hasil = np.full(benar.shape, maks, np.float32)
    for awal in range(0, len(benar), 512):
        atas = max(awal - bantal, 0)
        lajur = benar[atas : awal + 512 + bantal]
        if lajur.any():
            jarak = distance_transform_edt(~lajur, sampling=sel_m)[awal - atas :][:512]
            np.minimum(jarak, maks, out=hasil[awal : awal + 512], casting="unsafe")
    return hasil


def gambar(geometri, bentuk: tuple[int, int], transform: Affine, *, sentuh: bool) -> np.ndarray:
    if len(geometri) == 0:
        return np.zeros(bentuk, dtype=bool)
    return rasterize(geometri, bentuk, transform=transform, all_touched=sentuh, dtype="uint8") > 0


@dataclass
class Gedung:
    """Semua larik sebesar DEM."""

    dekat: np.ndarray
    """Pusat sel kurang dari 45 m dari sebuah tapak."""
    tutupan: np.ndarray
    """Bagian sel yang tertutup tapak, dibaurkan selebar resolusi DEM."""
    tinggi: np.ndarray
    """Di sekitar gedung yang tercatat 25 m ke atas."""


def gedung(dem: Dem, tapak: np.ndarray, tinggi_m: np.ndarray) -> Gedung:
    f = PERHALUS
    baris, kolom = dem.tinggi.shape
    bentuk, halus = (baris * f, kolom * f), dem.transform @ Affine.scale(1 / f)
    tertutup = gambar(tapak, bentuk, halus, sentuh=True)
    selatan, timur = dem.ukuran_sel_m()
    jarak = jarak_terbatas(tertutup, (selatan / f, timur / f), JARAK_GEDUNG_M + 1)
    menara = gambar(
        tapak[tinggi_m >= GEDUNG_TINGGI_M], dem.tinggi.shape, dem.transform, sentuh=True
    )
    isi = gambar(tapak, bentuk, halus, sentuh=False).reshape(baris, f, kolom, f).mean((1, 3))
    khusus = kawasan_khusus(dem, "gedung_tinggi")
    return Gedung(
        # Pusat sel jatuh di sudut empat sel halus.
        dekat=(jarak[f // 2 :: f, f // 2 :: f] <= JARAK_GEDUNG_M) | khusus,
        tutupan=gaussian_filter(isi, 0.7),
        tinggi=binary_dilation(menara, iterations=2) | khusus,
    )


def tapak_bangunan() -> tuple[np.ndarray, np.ndarray]:
    """Tapak bujur lintang dan tinggi tercatat. 0 berarti tidak tercatat."""
    baris, tapak = baca_overture("bangunan", "height, num_floors")
    tinggi = [t or TINGGI_LANTAI_M * (n or 0) for t, n in baris]
    return tapak, np.array(tinggi)


def kawasan_khusus(dem: Dem, aturan: str) -> np.ndarray:
    """Sel di dalam poligon data/masker-haram.geojson yang memakai aturan itu."""
    data = json.loads((AKAR / "data" / "masker-haram.geojson").read_text(encoding="utf-8"))
    poligon = [
        shapely.geometry.shape(f["geometry"])
        for f in data["features"]
        if f["properties"]["aturan"] == aturan
    ]
    return gambar(poligon, dem.tinggi.shape, dem.transform, sentuh=False)


def masker_haram(dem: Dem) -> np.ndarray:
    return kawasan_khusus(dem, "titik_kontrol")


def jalan_dan_gedung(tapak: np.ndarray) -> np.ndarray:
    """Titik kisi mesh yang jatuh di jalan atau gedung. Terowongan dilewati."""
    baris, garis = baca_overture(
        "jalan",
        "class, to_json(road_flags)::VARCHAR",
        "subtype = 'road' AND class NOT IN ('footway', 'path', 'steps', 'track', 'cycleway')",
    )
    lebar = [
        0
        if "is_tunnel" in (tanda or "")
        else SETENGAH_LEBAR_JALAN_M.get(kelas, SETENGAH_LEBAR_LAIN_M)
        for kelas, tanda in baris
    ]
    badan = shapely.buffer(ke_dunia(garis), lebar, quad_segs=2)
    # Titik kisi menjadi pusat piksel.
    transform = Affine(SPASI_M, 0, X0 - SPASI_M / 2, 0, SPASI_M, Z0 - SPASI_M / 2)
    semua = np.concatenate([badan[~shapely.is_empty(badan)], ke_dunia(tapak)])
    return gambar(semua, (SEL + 1, SEL + 1), transform, sentuh=True)
