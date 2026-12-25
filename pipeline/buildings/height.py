"""Tinggi bangunan: data bila ada, lalu jumlah lantai, lalu taksiran dari luas tapak dan DEM.

DEM GLO-30 merekam atap yang dibaurkan selebar 30 m. Selisihnya dengan tinggi tanah hasil PRD-07
tidak cukup teliti untuk satu gedung, tetapi cukup untuk membedakan kampung rendah dan blok tinggi.
"""

import numpy as np
from scipy.ndimage import maximum_filter

LANTAI_M = 3.2
PARAPET_M = 0.9
LUAS_M2 = np.array([20, 60, 120, 250, 500, 1000, 2500, 6000])
LANTAI_WAJAR = np.array([1.0, 1.6, 2.4, 3.4, 4.2, 5.0, 5.0, 3.5])
"""Rumah susun di Makkah umumnya tiga sampai lima lantai. Tapak yang sangat luas biasanya gudang."""
LANTAI_MAKS = np.array([1.5, 2.5, 5.0, 9.0, 16.0, 26.0, 26.0, 14.0])


def cuplik_selisih(asli, tanah, lon: np.ndarray, lat: np.ndarray) -> np.ndarray:
    """Selisih DEM terbesar di sel 3 x 3 sekitar bangunan."""
    selisih = maximum_filter(np.maximum(asli.tinggi - tanah.tinggi, 0), 3)
    t = asli.transform
    baris = np.clip(((lat - t.f) / t.e).astype(int), 0, selisih.shape[0] - 1)
    kolom = np.clip(((lon - t.c) / t.a).astype(int), 0, selisih.shape[1] - 1)
    return selisih[baris, kolom]


def taksir(luas: np.ndarray, selisih: np.ndarray, benih: np.ndarray) -> np.ndarray:
    """Jumlah lantai. `benih` 0 sampai 1 per bangunan supaya deretan atap tidak rata seperti meja."""
    logaritma = np.log(np.clip(luas, LUAS_M2[0], LUAS_M2[-1]))
    wajar = np.interp(logaritma, np.log(LUAS_M2), LANTAI_WAJAR)
    maks = np.interp(logaritma, np.log(LUAS_M2), LANTAI_MAKS)
    # Pembauran 30 m kira-kira membagi dua tinggi gedung sempit.
    dari_dem = 2 * selisih / LANTAI_M
    lantai = 0.55 * wajar + 0.45 * dari_dem + (benih - 0.5) * 1.4
    return np.clip(np.rint(lantai), 1, np.maximum(np.floor(maks), 1))


def tinggi(
    tercatat: np.ndarray,
    lantai: np.ndarray,
    luas: np.ndarray,
    selisih: np.ndarray,
    benih: np.ndarray,
) -> tuple[np.ndarray, np.ndarray]:
    """Tinggi meter dan sumbernya: 0 = data, 1 = lantai, 2 = taksiran."""
    hasil = taksir(luas, selisih, benih) * LANTAI_M + PARAPET_M
    sumber = np.full(len(luas), 2, np.uint8)
    ada = lantai > 0
    hasil[ada], sumber[ada] = lantai[ada] * LANTAI_M, 1
    ada = tercatat > 0
    hasil[ada], sumber[ada] = tercatat[ada], 0
    return hasil, sumber
