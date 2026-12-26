"""Perkemahan Arafah dari citra: petak putih di dalam batas Arafah diisi deretan tenda.

Overture dan OSM tidak memuat tenda musiman ini. Citra Sentinel-2 yang dipakai diambil 20 Mei 2026,
menjelang wukuf 1447 H, jadi kain putihnya terlihat. Letak bloknya dari citra; susunan tenda di
dalam blok adalah perkiraan (tingkat C).
"""

import numpy as np
import shapely
from scipy.ndimage import gaussian_filter

from osm import masyair as M
from osm.bagian import MASYAIR, poligon, semua
from terrain.wilayah import SPASI_M, X0, Z0

SEL_M = 9.6
"""Jarak antar deret, termasuk gang."""
LEBAR_M = 8.0
TERANG = 0.4
JENUH = 0.2
PANJANG_MAKS = 5
"""Modul terbanyak dalam satu deret sebelum ada gang melintang."""


def arah_blok(terang: np.ndarray) -> float:
    """Arah utama jalan di antara blok, dari tensor struktur citra. Radian di sumbu (x, z)."""
    gz, gx = np.gradient(gaussian_filter(terang, 1.2))
    j = np.array([(gx * gx).sum(), (gz * gz).sum(), (gx * gz).sum()])
    return float(0.5 * np.arctan2(2 * j[2], j[0] - j[1])) + np.pi / 2


def deret(warna: np.ndarray, terlarang: shapely.Geometry, cuplik) -> list[shapely.Polygon]:
    arafah = poligon(semua(MASYAIR)[f"way/{M.ARAFAH}"])
    x0, z0, x1, z1 = arafah.bounds
    # Blok di utara dan selatan plaza mengikuti jaringan jalan yang berbeda arah.
    batas = 6900.0
    hasil = []
    for z_awal, z_akhir in ((z0, batas), (batas, z1)):
        potong = warna[
            int((z_awal - Z0) / SPASI_M) : int((z_akhir - Z0) / SPASI_M),
            int((x0 - X0) / SPASI_M) : int((x1 - X0) / SPASI_M),
        ].mean(-1)
        t = arah_blok(potong)
        u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)])
        pusat = np.array([(x0 + x1) / 2, (z_awal + z_akhir) / 2])
        n = int(np.hypot(x1 - x0, z_akhir - z_awal) / 2 / SEL_M) + 1
        i, k = np.meshgrid(np.arange(-n, n + 1), np.arange(-n, n + 1))
        p = pusat + i[..., None] * SEL_M * u + k[..., None] * SEL_M * v
        c = np.stack(
            [cuplik(warna[..., s], p[..., 0].ravel(), p[..., 1].ravel()) for s in range(3)], -1
        )
        c = c.reshape(*p.shape[:2], 3)
        ada = (c.mean(-1) > TERANG) & ((c.max(-1) - c.min(-1)) < JENUH * c.max(-1))
        ada &= (p[..., 1] >= z_awal) & (p[..., 1] < z_akhir)
        ada &= shapely.contains_xy(arafah, p[..., 0], p[..., 1])
        ada &= ~shapely.contains_xy(terlarang, p[..., 0], p[..., 1])
        for baris in range(ada.shape[0]):
            kolom = 0
            while kolom < ada.shape[1]:
                if not ada[baris, kolom]:
                    kolom += 1
                    continue
                akhir = kolom
                while akhir < ada.shape[1] and ada[baris, akhir] and akhir - kolom < PANJANG_MAKS:
                    akhir += 1
                a, b = p[baris, kolom] - u * LEBAR_M / 2, p[baris, akhir - 1] + u * LEBAR_M / 2
                w = v * LEBAR_M / 2
                hasil.append(shapely.Polygon([a - w, b - w, b + w, a + w]))
                kolom = akhir
    return hasil
