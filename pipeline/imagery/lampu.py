"""Peta cahaya jalan malam hari, 2048 x 2048 untuk seluruh wilayah. Pakai: python -m imagery.lampu"""

import numpy as np
import rasterio
import shapely
from rasterio import Affine
from rasterio.features import rasterize
from scipy.ndimage import gaussian_filter

from osm.bagian import wilayah_landmark
from terrain import mask
from terrain.fetch import KELUARAN
from terrain.wilayah import SEL, SPASI_M, X0, Z0

TERANG = {"motorway": 1.0, "trunk": 0.95, "primary": 0.85, "secondary": 0.7, "tertiary": 0.55}
TERANG_LAIN = 0.32
"""Gang permukiman lebih redup, tetapi rapat, jadi kampung tampak berpendar merata."""


def main() -> None:
    baris, garis = mask.baca_overture(
        "jalan",
        "class, to_json(road_flags)::VARCHAR",
        "subtype = 'road' AND class NOT IN ('footway', 'path', 'steps', 'track', 'cycleway')",
    )
    dunia = mask.ke_dunia(garis)
    n = SEL // 2
    transform = Affine(SPASI_M * 2, 0, X0, 0, SPASI_M * 2, Z0)
    urut = sorted(
        (TERANG.get(k, TERANG_LAIN), i)
        for i, (k, t) in enumerate(baris)
        if "is_tunnel" not in (t or "")
    )
    peta = rasterize(
        ((shapely.buffer(dunia[i], 7), kuat) for kuat, i in urut),
        (n, n),
        transform=transform,
        all_touched=True,
        dtype="float32",
    )
    # Inti jalan yang tajam ditambah pendar lembut di sekelilingnya.
    pendar = np.clip(peta * 0.75 + gaussian_filter(peta, 1.6) * 0.55, 0, 1)
    # Kawasan masjid diterangi lampunya sendiri.
    masjid = rasterize([wilayah_landmark()], (n, n), transform=transform, dtype="uint8") > 0
    pendar[masjid] = 0
    abu = np.rint(pendar * 255).astype(np.uint8)
    with rasterio.open(
        KELUARAN / "aset" / "lampu.webp",
        "w",
        driver="WEBP",
        height=n,
        width=n,
        count=3,
        dtype="uint8",
        quality=80,
    ) as f:
        f.write(np.stack([abu] * 3))
    print((KELUARAN / "aset" / "lampu.webp").stat().st_size)


if __name__ == "__main__":
    main()
