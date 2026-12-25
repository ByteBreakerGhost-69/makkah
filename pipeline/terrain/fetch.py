"""Menyatukan dua petak GLO-30 dan memotongnya ke wilayah terrain."""

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import rasterio
from scipy.interpolate import RectBivariateSpline
from scipy.ndimage import map_coordinates, spline_filter

import fetch
from geo.crs import lon_lat_to_world, world_to_lon_lat
from terrain.wilayah import SEL, SISI_M, SPASI_M, X0, Z0, batas_lon_lat

ID_SUMBER = "copdem-glo30"
KELUARAN = fetch.AKAR / "pipeline" / "out"


@dataclass
class Dem:
    """Tinggi EGM2008 dalam meter. Baris ke selatan, kolom ke timur, nilai di pusat sel."""

    tinggi: np.ndarray
    transform: rasterio.Affine

    def lon_lat(self) -> tuple[np.ndarray, np.ndarray]:
        """Bujur tiap kolom dan lintang tiap baris, di pusat sel."""
        baris, kolom = self.tinggi.shape
        t = self.transform
        return t.c + (np.arange(kolom) + 0.5) * t.a, t.f + (np.arange(baris) + 0.5) * t.e

    def dunia(self) -> tuple[np.ndarray, np.ndarray]:
        """x dan z dunia di setiap pusat sel."""
        lon, lat = self.lon_lat()
        x, _, z = lon_lat_to_world(*np.meshgrid(lon, lat))
        return x, z

    def ukuran_sel_m(self) -> tuple[float, float]:
        """Ukuran sel (selatan, timur) di tengah wilayah."""
        x, z = self.dunia()
        b, k = x.shape[0] // 2, x.shape[1] // 2
        return float(z[b + 1, k] - z[b, k]), float(x[b, k + 1] - x[b, k])

    def di_kisi(self) -> np.ndarray:
        """Mencuplik ke kisi mesh 8,5 m dengan spline kubik."""
        # Pembalikan proyeksi sangat mulus, jadi cukup dihitung di 65 x 65 titik lalu diinterpolasi.
        kasar = np.linspace(0, SISI_M, 65)
        x, z = np.meshgrid(X0 + kasar, Z0 + kasar)
        lon, lat, _ = world_to_lon_lat(x, 0.0, z)
        t = self.transform
        halus = np.arange(SEL + 1) * SPASI_M
        kolom = RectBivariateSpline(kasar, kasar, (lon - t.c) / t.a - 0.5)
        baris = RectBivariateSpline(kasar, kasar, (lat - t.f) / t.e - 0.5)
        koefisien = spline_filter(self.tinggi.astype(np.float64), order=3)
        hasil = np.empty((SEL + 1, SEL + 1), np.float32)
        for awal in range(0, SEL + 1, 256):
            lajur = halus[awal : awal + 256]
            titik = [baris(lajur, halus), kolom(lajur, halus)]
            map_coordinates(
                koefisien, titik, order=3, prefilter=False, output=hasil[awal : awal + 256]
            )
        return hasil

    def simpan(self, tujuan: Path) -> None:
        tujuan.parent.mkdir(parents=True, exist_ok=True)
        with rasterio.open(
            tujuan,
            "w",
            driver="GTiff",
            height=self.tinggi.shape[0],
            width=self.tinggi.shape[1],
            count=1,
            dtype="float32",
            crs="EPSG:4326",
            transform=self.transform,
            compress="deflate",
            predictor=3,
        ) as f:
            f.write(self.tinggi.astype(np.float32), 1)


def baca(berkas: Path) -> Dem:
    with rasterio.open(berkas) as f:
        return Dem(f.read(1), f.transform)


def dem_asli() -> Dem:
    """Memotong di batas sel, jadi tidak ada nilai yang dicuplik ulang."""
    barat, timur = (baca(b) for b in fetch.ambil(ID_SUMBER))
    t = barat.transform
    if not np.isclose(t.c + t.a * barat.tinggi.shape[1], timur.transform.c):
        raise ValueError("kedua petak DEM tidak bersambung")
    lon0, lat0, lon1, lat1 = batas_lon_lat(600)
    k0, k1 = int((lon0 - t.c) / t.a), int((lon1 - t.c) / t.a) + 1
    b0, b1 = int((lat1 - t.f) / t.e), int((lat0 - t.f) / t.e) + 1
    tinggi = np.hstack([barat.tinggi, timur.tinggi])[b0:b1, k0:k1]
    return Dem(tinggi, t @ rasterio.Affine.translation(k0, b0))
