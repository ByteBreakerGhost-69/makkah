"""Satu muka kecil untuk tiap bahan, biasa dan sebagai instans.

Engine memuatnya lebih dulu supaya semua shader dikompilasi di latar selagi petak masih diunduh.
Susunan atributnya harus sama dengan landmark asli, jadi berkas ini lewat jalur ekspor yang sama.
"""

from kit.mesh import BAHAN, Susunan
from landmarks.dasar import Instans, bersihkan, ekspor

TANPA_INSTANS = {
    "kiswah",
    "lantai",
    "lantai-mataf",
    "hotel",
    "jam",
    "batu-hitam",
    "kaca",
    "pintu",
    "batu-hajar",
}


def bangun() -> dict:
    bersihkan()
    for i, nama in enumerate(BAHAN):
        s = Susunan()
        s.poligon([(i * 2, 0, 0), (i * 2 + 1, 0, 0), (i * 2 + 1, 0, 3), (i * 2, 0, 3)], nama)
        s.objek(f"p-{nama}")
        if nama not in TANPA_INSTANS:
            t = Susunan()
            t.poligon([(0, 4, 0), (1, 4, 0), (1, 4, 3), (0, 4, 3)], nama)
            ada = Instans(f"i-{nama}", t)
            ada.taruh(i * 2, 0, 0)
            ada.taruh(i * 2, 3, 0, 0.4, (1.2, 1, 1))
            ada.wujudkan()
    return ekspor("pemanas")
