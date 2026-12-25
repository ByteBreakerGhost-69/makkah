"""Warna tanah dari Sentinel-2 L2A: reflektansi permukaan, jadi langsung bisa dipakai sebagai albedo.

Pakai: python -m imagery.build
"""

import os
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy.ndimage import map_coordinates

from fetch import AKAR
from geo.crs import world_to_lon_lat
from terrain.fetch import KELUARAN
from terrain.wilayah import SEL, SPASI_M, X0, Z0, batas_lon_lat

ADEGAN = "S2B_{petak}_20260520_0_L2A"
"""20 Mei 2026: matahari 72 derajat, jadi hampir tanpa bayangan yang terpanggang ke dalam warna."""
PETAK = ("37QED", "37QFD")
KANAL = ("B04", "B03", "B02")
JARINGAN = {
    "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR",
    "GDAL_HTTP_MAX_RETRY": 5,
    "GDAL_HTTP_RETRY_DELAY": 3,
}
RAW = AKAR / "pipeline" / "raw" / "sentinel-2"
DASAR = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs"


def berkas(petak: str, kanal: str):
    return RAW / f"{ADEGAN.format(petak=petak)}-{kanal}.tif"


def unduh(petak: str, kanal: str) -> None:
    """Hanya jendela di sekitar Makkah, bukan seluruh petak 110 km."""
    tujuan = berkas(petak, kanal)
    if tujuan.exists():
        return
    RAW.mkdir(parents=True, exist_ok=True)
    nama = ADEGAN.format(petak=petak)
    tahun, bulan = nama.split("_")[2][:4], int(nama.split("_")[2][4:6])
    alamat = f"{DASAR}/{petak[:2]}/{petak[2]}/{petak[3:]}/{tahun}/{bulan}/{nama}/{kanal}.tif"
    barat, selatan, timur, utara = batas_lon_lat(300)
    with rasterio.Env(**JARINGAN), rasterio.open(alamat) as f:
        ke_utm = Transformer.from_crs("EPSG:4326", f.crs, always_xy=True)
        x0, y0, x1, y1 = ke_utm.transform_bounds(barat, selatan, timur, utara)
        jendela = from_bounds(x0, y0, x1, y1, f.transform).round_offsets().round_lengths()
        jendela = jendela.intersection(rasterio.windows.Window(0, 0, f.width, f.height))
        isi = f.read(1, window=jendela)
        profil = {
            "driver": "GTiff",
            "height": isi.shape[0],
            "width": isi.shape[1],
            "count": 1,
            "dtype": isi.dtype,
            "crs": f.crs,
            "transform": f.window_transform(jendela),
            "compress": "deflate",
        }
    sementara = tujuan.with_suffix(".part")
    with rasterio.open(sementara, "w", **profil) as f:
        f.write(isi, 1)
    os.replace(sementara, tujuan)


def reflektansi() -> np.ndarray:
    """Larik (4097, 4097, 3) di kisi terrain, linear 0 sampai 1."""
    lajur = np.arange(SEL + 1) * SPASI_M
    hasil = np.zeros((SEL + 1, SEL + 1, 3), np.float32)
    for petak in PETAK:
        for i, kanal in enumerate(KANAL):
            with rasterio.open(berkas(petak, kanal)) as f:
                isi = f.read(1).astype(np.float32)
                ke_utm = Transformer.from_crs("EPSG:4326", f.crs, always_xy=True)
                balik = ~f.transform
            for awal in range(0, SEL + 1, 512):
                x, z = np.meshgrid(X0 + lajur, Z0 + lajur[awal : awal + 512])
                lon, lat, _ = world_to_lon_lat(x, 0.0, z)
                timur, utara = ke_utm.transform(lon, lat)
                kolom = balik.a * timur + balik.c - 0.5
                baris = balik.e * utara + balik.f - 0.5
                nilai = map_coordinates(isi, [baris, kolom], order=1, cval=0, output="f4")
                potong = hasil[awal : awal + 512, :, i]
                np.copyto(potong, nilai, where=(potong == 0) & (nilai > 0))
    return hasil / 10000


def main() -> None:
    with ThreadPoolExecutor(6) as kolam:
        list(kolam.map(lambda a: unduh(*a), [(p, k) for p in PETAK for k in KANAL]))
    warna = reflektansi()
    print(
        "persentil",
        np.percentile(warna[::8, ::8], [0, 1, 5, 50, 95, 99, 100], axis=(0, 1)).round(3),
    )
    np.save(KELUARAN / "warna.npy", warna.astype(np.float16))


if __name__ == "__main__":
    main()
