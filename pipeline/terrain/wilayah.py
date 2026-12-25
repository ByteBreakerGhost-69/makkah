"""Bujur sangkar terrain di koordinat dunia dan ukuran quadtree-nya."""

import numpy as np

from geo.crs import world_to_lon_lat

SPASI_M = 8.5
"""Jarak titik kisi terhalus. Kelipatannya bilangan biner tepat, jadi tepi petak tidak bergeser."""
SEL = 4096
TINGKAT = 6
"""Petak terhalus berisi 4096 / 2^5 = 128 sel, sekitar 1,1 km."""
SISI_M = SPASI_M * SEL
X0, Z0 = -1640 * SPASI_M, -1886 * SPASI_M
"""Sudut barat laut. Bujur sangkar ini menutup cakupan 39,70-40,02 BT, 21,30-21,52 LU."""


def batas_lon_lat(tambahan_m: float = 0.0) -> tuple[float, float, float, float]:
    """Kotak barat, selatan, timur, utara yang menutup seluruh bujur sangkar."""
    tepi = np.linspace(-tambahan_m, SISI_M + tambahan_m, 65)
    awal, akhir = np.full(65, -tambahan_m), np.full(65, SISI_M + tambahan_m)
    x = X0 + np.concatenate([tepi, tepi, awal, akhir])
    z = Z0 + np.concatenate([awal, akhir, tepi, tepi])
    lon, lat, _ = world_to_lon_lat(x, 0.0, z)
    return float(lon.min()), float(lat.min()), float(lon.max()), float(lat.max())
