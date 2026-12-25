"""Detail di bawah resolusi DEM: batuan di lereng, pasir di lembah. Hiasan, bukan data."""

import numpy as np
from scipy.ndimage import gaussian_filter

from terrain.mask import jarak_terbatas
from terrain.wilayah import SEL, SPASI_M

AMPLITUDO_MAKS_M = 1.5
AMPLITUDO_PASIR_M = 0.1
LERENG_MULAI, LERENG_PENUH = 0.15, 0.6
"""Kemiringan (naik per datar) saat batuan mulai muncul dan saat penuh."""
RAMPAI_M = 25
"""Noise tumbuh dari nol ke penuh sejauh ini dari jalan dan gedung."""
BENIH = 7


def kemiringan(y: np.ndarray) -> np.ndarray:
    dz, dx = np.gradient(y, SPASI_M)
    return np.hypot(dx, dz)


def noise(y: np.ndarray, jalan_gedung: np.ndarray) -> np.ndarray:
    """`jalan_gedung` benar di titik yang noisenya harus tepat nol."""
    acak = np.random.default_rng(BENIH).standard_normal((SEL + 1, SEL + 1), dtype=np.float32)
    halus = gaussian_filter(acak, 0.6)
    # Panjang gelombang di atas sekitar 30 m milik DEM, jadi dibuang dari noise.
    pita = halus - gaussian_filter(acak, 1.5)
    pita = np.clip(pita / (2.5 * pita.std()), -1, 1)
    t = np.clip((kemiringan(y) - LERENG_MULAI) / (LERENG_PENUH - LERENG_MULAI), 0, 1)
    batu = t * t * (3 - 2 * t)
    amplitudo = AMPLITUDO_PASIR_M + (AMPLITUDO_MAKS_M - AMPLITUDO_PASIR_M) * batu
    jauh = jarak_terbatas(jalan_gedung, (SPASI_M, SPASI_M), RAMPAI_M)
    return (pita * amplitudo * (jauh / RAMPAI_M)).astype(np.float32)
