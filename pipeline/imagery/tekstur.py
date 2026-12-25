"""Menulis warna.npy menjadi tekstur WebP yang dipakai engine. Pakai: python -m imagery.tekstur"""

import numpy as np
import rasterio
from scipy.ndimage import gaussian_filter

from terrain.fetch import KELUARAN

PUTIH = 0.62
"""Reflektansi yang menjadi 255. Atap marmer di atasnya dipotong; engine mengalikannya kembali."""


def srgb(linear: np.ndarray) -> np.ndarray:
    x = np.clip(linear, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)


def simpan(warna: np.ndarray, nama: str, mutu: int) -> None:
    folder = KELUARAN / "aset"
    folder.mkdir(parents=True, exist_ok=True)
    gambar = np.rint(srgb(warna / PUTIH) * 255).astype(np.uint8)
    with rasterio.open(
        folder / nama,
        "w",
        driver="WEBP",
        height=gambar.shape[0],
        width=gambar.shape[1],
        count=3,
        dtype="uint8",
        quality=mutu,
    ) as f:
        f.write(np.moveaxis(gambar, -1, 0))
    print(nama, (folder / nama).stat().st_size)


def main() -> None:
    warna = np.load(KELUARAN / "warna.npy").astype(np.float32)
    # Kisi 4097 titik menjadi 4096 texel: tiap texel rata-rata empat titik di sekelilingnya.
    texel = (warna[:-1, :-1] + warna[1:, :-1] + warna[:-1, 1:] + warna[1:, 1:]) / 4
    # Mengembalikan ketajaman yang hilang karena dua kali interpolasi.
    tajam = np.stack(
        [texel[..., c] * 1.6 - gaussian_filter(texel[..., c], 1.0) * 0.6 for c in range(3)], -1
    )
    simpan(tajam, "citra4k.webp", 86)
    simpan(texel.reshape(2048, 2, 2048, 2, 3).mean((1, 3)), "citra2k.webp", 86)


if __name__ == "__main__":
    main()
