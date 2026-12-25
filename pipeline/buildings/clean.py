"""Merapikan tapak: buang yang terlalu kecil, betulkan yang tidak sah, sederhanakan, sikukan."""

import numpy as np
import shapely

LUAS_MINIMAL_M2 = 12
TOLERANSI_M = 0.3
SIKU_DERAJAT = 8


def sikukan(koordinat: np.ndarray) -> np.ndarray:
    """Memutar tiap sisi yang hampir sejajar sumbu utama gedung menjadi tepat sejajar."""
    p = koordinat[:-1]
    if not 4 <= len(p) <= 24:
        return koordinat
    sisi = np.roll(p, -1, axis=0) - p
    panjang = np.hypot(*sisi.T)
    if (panjang < 0.05).any():
        return koordinat
    sudut = np.arctan2(sisi[:, 1], sisi[:, 0])
    utama = np.angle(np.sum(panjang * np.exp(4j * sudut))) / 4
    beda = (sudut - utama + np.pi / 4) % (np.pi / 2) - np.pi / 4
    if np.abs(beda).max() > np.radians(SIKU_DERAJAT):
        return koordinat
    # Tiap sisi menjadi garis lurus lewat titik tengahnya; sudut baru adalah perpotongannya.
    arah = np.rint((sudut - utama) / (np.pi / 2)).astype(int) % 2
    if (arah == np.roll(arah, -1)).any():
        return koordinat
    u = np.array([np.cos(utama), np.sin(utama)])
    v = np.array([-u[1], u[0]])
    tengah = p + sisi / 2
    # Sisi searah u punya nilai v tetap, dan sebaliknya.
    tetap = np.where(arah == 0, tengah @ v, tengah @ u)
    sebelum = np.roll(tetap, 1)
    nilai_u = np.where(arah == 0, sebelum, tetap)
    nilai_v = np.where(arah == 0, tetap, sebelum)
    baru = nilai_u[:, None] * u + nilai_v[:, None] * v
    if np.abs(baru - p).max() > 1.5:
        return koordinat
    return np.vstack([baru, baru[:1]])


def rapikan(tapak: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Mengembalikan poligon tunggal dan nomor asalnya."""
    sah = shapely.make_valid(tapak)
    bagian, asal = shapely.get_parts(sah, return_index=True)
    poligon = shapely.get_type_id(bagian) == 3
    bagian, asal = bagian[poligon], asal[poligon]
    sederhana = shapely.simplify(bagian, TOLERANSI_M)
    luar = shapely.get_num_interior_rings(sederhana) == 0
    sederhana[luar] = [
        shapely.polygons(sikukan(shapely.get_coordinates(p))) for p in sederhana[luar]
    ]
    rusak = ~shapely.is_valid(sederhana) | shapely.is_empty(sederhana)
    # Tapak yang berubah lebih dari 10% kembali ke bentuk aslinya.
    beda = np.zeros(len(bagian))
    beda[~rusak] = shapely.area(shapely.symmetric_difference(sederhana[~rusak], bagian[~rusak]))
    rusak |= beda > 0.1 * shapely.area(bagian)
    sederhana[rusak] = bagian[rusak]
    pakai = (shapely.area(sederhana) >= LUAS_MINIMAL_M2) & shapely.is_valid(sederhana)
    # Putaran berlawanan jarum jam dilihat dari atas, dengan z ke selatan.
    return shapely.orient_polygons(sederhana[pakai], exterior_cw=False), asal[pakai]
