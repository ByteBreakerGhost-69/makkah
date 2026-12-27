"""Unsur berulang: lengkungan, kolom, kubah, merlon, jendela, lampu. Semua fungsi murni."""

import itertools
import math

import numpy as np

from kit.mesh import Susunan


def garis_lengkung(
    lebar: float, pangkal: float, runcing: float, ruas: int
) -> list[tuple[float, float]]:
    """Bukaan (x, z) dari kaki kanan naik ke puncak lalu turun ke kaki kiri.

    `runcing` adalah jari-jari busur dibagi lebar: 0,5 setengah lingkaran, 1 sama sisi.
    """
    r = max(runcing, 0.5) * lebar
    pusat = r - lebar / 2
    puncak = math.acos(pusat / r)
    kanan = [
        (-pusat + r * math.cos(puncak * i / ruas), pangkal + r * math.sin(puncak * i / ruas))
        for i in range(ruas + 1)
    ]
    kiri = [(-x, z) for x, z in reversed(kanan[:-1])]
    return [(lebar / 2, 0.0), *kanan, *kiri, (-lebar / 2, 0.0)]


def puncak_lengkung(lebar: float, pangkal: float, runcing: float) -> float:
    r = max(runcing, 0.5) * lebar
    return pangkal + math.sqrt(r * r - (r - lebar / 2) ** 2)


def dinding_lengkung(
    s: Susunan,
    *,
    lebar: float,
    tinggi: float,
    bukaan: float,
    pangkal: float,
    runcing: float,
    tebal: float,
    ruas: int,
    bahan: str,
    bahan_busur: tuple[str, str] | None = None,
    lebar_busur: float = 0.0,
    belakang: bool = True,
) -> None:
    """Satu modul dinding berlubang lengkung, muka depan di y = -tebal/2.

    Muka depan dan belakang satu poligon cekung; Blender yang membaginya menjadi segitiga.
    """
    dalam = garis_lengkung(bukaan, pangkal, runcing, ruas)
    w, d = lebar / 2, tebal / 2
    garis = [(w, 0.0), (w, tinggi), (-w, tinggi), (-w, 0.0), *reversed(dalam)]
    s.poligon([(x, -d, z) for x, z in garis], bahan)
    if belakang:
        s.poligon([(x, d, z) for x, z in reversed(garis)], bahan)
    # Sisi dalam bukaan.
    for (ax, az), (bx, bz) in itertools.pairwise(dalam):
        s.poligon([(ax, -d, az), (bx, -d, bz), (bx, d, bz), (ax, d, az)], bahan)
    if bahan_busur and lebar_busur > 0:
        busur_batu(s, bukaan, pangkal, runcing, lebar_busur, d + 0.04, ruas, bahan_busur)


def busur_batu(s, bukaan, pangkal, runcing, tebal, d, ruas, dua_bahan) -> None:
    """Batu lengkung berselang-seling di muka dinding, menonjol sedikit."""
    r = max(runcing, 0.5) * bukaan
    pusat = r - bukaan / 2
    puncak = math.acos(pusat / r)
    # Di puncak kedua busur luar bertemu, jadi sudutnya sedikit berbeda.
    puncak_luar = math.acos(pusat / (r + tebal))
    batu = max(5, ruas)
    for sisi in (1, -1):
        for i in range(batu):
            a = [puncak * k / batu for k in (i, i + 1)]
            b = [puncak_luar * k / batu for k in (i, i + 1)]
            q = [
                (sisi * (-pusat + r * math.cos(a[0])), pangkal + r * math.sin(a[0])),
                (
                    sisi * (-pusat + (r + tebal) * math.cos(b[0])),
                    pangkal + (r + tebal) * math.sin(b[0]),
                ),
                (
                    sisi * (-pusat + (r + tebal) * math.cos(b[1])),
                    pangkal + (r + tebal) * math.sin(b[1]),
                ),
                (sisi * (-pusat + r * math.cos(a[1])), pangkal + r * math.sin(a[1])),
            ]
            nama = dua_bahan[i % 2]
            for y, maju in ((-d, True), (d, False)):
                t = [(x, y, z) for x, z in q]
                s.poligon(t if maju == (sisi > 0) else t[::-1], nama)


def kolom(
    s: Susunan,
    tinggi: float,
    jari: float,
    sisi: int,
    bahan="marmer",
    kepala="marmer",
    *,
    ringkas=False,
) -> None:
    """Kolom bulat dengan alas persegi dan kepala melebar. `ringkas` untuk yang jarang dilihat dekat."""
    a = jari * 1.45
    if ringkas:
        s.kotak(-a, -a, 0, a, a, jari * 0.9, bahan, bawah=False, atas=False)
        s.putar(
            [
                (jari, jari * 0.9),
                (jari * 0.92, tinggi - jari * 2.2),
                (jari * 1.6, tinggi - jari * 0.6),
            ],
            sisi,
            bahan,
        )
        b = jari * 1.65
        s.kotak(-b, -b, tinggi - jari * 0.6, b, b, tinggi, kepala, atas=False)
        return
    s.kotak(-a, -a, 0, a, a, jari * 0.7, bahan, bawah=False)
    s.putar(
        [
            (jari * 1.35, jari * 0.7),
            (jari * 1.35, jari * 0.95),
            (jari * 1.05, jari * 1.25),
            (jari, jari * 1.5),
        ],
        sisi,
        bahan,
    )
    atas = tinggi - jari * 3.1
    s.putar([(jari, jari * 1.5), (jari * 0.9, atas)], sisi, bahan)
    s.putar(
        [
            (jari * 1.08, atas),
            (jari * 1.08, atas + jari * 0.22),
            (jari * 0.92, atas + jari * 0.3),
            (jari * 1.0, atas + jari * 1.2),
            (jari * 1.35, atas + jari * 2.0),
            (jari * 1.62, atas + jari * 2.35),
        ],
        sisi,
        kepala,
    )
    b = jari * 1.65
    s.kotak(-b, -b, atas + jari * 2.35, b, b, tinggi, kepala)


def profil_kubah(
    jari: float, tinggi: float, ruas: int, lancip: float = 0.0
) -> list[tuple[float, float]]:
    """Setengah profil kubah. `lancip` 0 bulat, 1 bawang runcing."""
    hasil = []
    for i in range(ruas + 1):
        t = i / ruas * math.pi / 2
        r = math.cos(t) * (1 + 0.08 * lancip * math.sin(2 * t))
        z = math.sin(t) ** (1 - 0.18 * lancip)
        hasil.append((jari * max(r, 0.0), tinggi * z))
    hasil[-1] = (0.0, tinggi)
    return hasil


def kubah(
    s: Susunan,
    jari: float,
    tinggi: float,
    *,
    tambur=0.0,
    sisi=20,
    ruas=7,
    lancip=0.3,
    bahan="plester",
    bahan_tambur="marmer",
    mustaka=1.0,
    sabit=True,
    hiasan=False,
) -> None:
    """Kubah di atas tambur dengan mustaka emas. Alas di z = 0."""
    if tambur > 0:
        s.putar(
            [
                (jari * 1.06, 0),
                (jari * 1.06, tambur * 0.82),
                (jari * 1.12, tambur * 0.86),
                (jari * 1.12, tambur),
                (jari, tambur),
            ],
            sisi,
            bahan_tambur,
            halus=False,
        )
    s.putar([(r, z + tambur) for r, z in profil_kubah(jari, tinggi, ruas, lancip)], sisi, bahan)
    if hiasan:
        from kit import hias

        n = max(8, round(2 * math.pi * jari / 2.6))
        hias.rusuk(s, jari, tinggi, tambur, banyak=n, ruas=ruas, lancip=lancip)
        if tambur > 1.4:
            hias.jendela_tambur(s, jari, tambur, n)
    if mustaka > 0:
        pucuk(s, tambur + tinggi - 0.02 * jari, mustaka, sabit=sabit)


PUCUK_TINGGI = 1.02 + 0.22 * math.sin(math.radians(52))
"""Tinggi ujung sabit di atas alas mustaka berskala satu."""


def pucuk(s: Susunan, z: float, skala: float, sisi: int = 8, sabit: bool = True) -> None:
    """Mustaka: tiga bola mengecil dan bulan sabit."""
    if not sabit:
        # Mustaka kecil di deretan kubah: cukup satu bola dan ujungnya.
        s.putar(
            [
                (0.06 * skala, z),
                (0.14 * skala, z + 0.3 * skala),
                (0.03 * skala, z + 0.62 * skala),
                (0.0, z + 1.2 * skala),
            ],
            4,
            "emas",
        )
        return
    p = [
        (0.10, 0),
        (0.05, 0.12),
        (0.16, 0.28),
        (0.05, 0.44),
        (0.11, 0.56),
        (0.03, 0.68),
        (0.03, 0.82),
        (0.0, 0.84),
    ]
    s.putar([(r * skala, z + h * skala) for r, h in p], sisi, "emas")
    if sabit:
        bulan_sabit(s, (0, 0, z + 1.02 * skala), 0.22 * skala, 0.05 * skala, 12)


def bulan_sabit(s: Susunan, pusat, jari: float, tebal: float, ruas: int) -> None:
    """Sabit tegak di bidang x-z, terbuka ke atas."""
    x0, y0, z0 = pusat
    luar, dalam = [], []
    bukaan = math.radians(38)
    for i in range(ruas + 1):
        t = -math.pi / 2 + (math.pi - bukaan) * (2 * i / ruas - 1)
        luar.append((x0 + jari * math.cos(t), z0 + jari * math.sin(t)))
        # Lingkaran dalam digeser ke atas sehingga ujungnya meruncing.
        k = 1 - abs(2 * i / ruas - 1) ** 2
        r = jari * (1 - 0.42 * k)
        dalam.append((x0 + r * math.cos(t), z0 + r * math.sin(t) + jari * 0.06 * k))
    for i in range(ruas):
        a, b, c, d = luar[i], luar[i + 1], dalam[i + 1], dalam[i]
        for y, maju in ((y0 - tebal, True), (y0 + tebal, False)):
            t = [(x, y, z) for x, z in (a, b, c, d)]
            t = [q for j, q in enumerate(t) if math.dist(q, t[j - 1]) > 1e-7]
            if len(t) >= 3:
                s.poligon(t if maju else t[::-1], "emas")
        for (p, q), maju in (((a, b), False), ((d, c), True)):
            t = [
                (p[0], y0 - tebal, p[1]),
                (q[0], y0 - tebal, q[1]),
                (q[0], y0 + tebal, q[1]),
                (p[0], y0 + tebal, p[1]),
            ]
            if math.dist(p, q) > 1e-7:
                s.poligon(t if maju else t[::-1], "emas")


def merlon(s: Susunan, lebar: float, tinggi: float, tebal: float, bahan="marmer") -> None:
    """Hiasan tepi atap berbentuk daun runcing."""
    w = lebar / 2
    garis = [
        (-w * 0.55, 0),
        (w * 0.55, 0),
        (w * 0.55, tinggi * 0.18),
        (w * 0.92, tinggi * 0.42),
        (w * 0.6, tinggi * 0.72),
        (0, tinggi),
        (-w * 0.6, tinggi * 0.72),
        (-w * 0.92, tinggi * 0.42),
        (-w * 0.55, tinggi * 0.18),
    ]
    d = tebal / 2
    s.poligon([(x, -d, z) for x, z in garis], bahan)
    s.poligon([(x, d, z) for x, z in reversed(garis)], bahan)
    for (ax, az), (bx, bz) in zip(garis, garis[1:] + garis[:1], strict=True):
        if az == 0 and bz == 0:
            continue
        s.poligon([(bx, -d, bz), (ax, -d, az), (ax, d, az), (bx, d, bz)], bahan)


def lis(
    s: Susunan, lebar: float, z: float, tinggi: float, tonjol: float, tebal: float, bahan: str
) -> None:
    """Pelipit mendatar bertingkat di muka depan modul."""
    d = tebal / 2
    w = lebar / 2
    s.poligon(
        [
            (-w, -d - tonjol, z + tinggi * 0.4),
            (w, -d - tonjol, z + tinggi * 0.4),
            (w, -d - tonjol, z + tinggi),
            (-w, -d - tonjol, z + tinggi),
        ],
        bahan,
    )
    s.poligon(
        [
            (-w, -d, z),
            (w, -d, z),
            (w, -d - tonjol, z + tinggi * 0.4),
            (-w, -d - tonjol, z + tinggi * 0.4),
        ],
        bahan,
    )
    s.poligon(
        [
            (-w, -d - tonjol, z + tinggi),
            (w, -d - tonjol, z + tinggi),
            (w, -d, z + tinggi),
            (-w, -d, z + tinggi),
        ],
        bahan,
    )


def lampu_gantung(s: Susunan, jari: float, sisi: int = 8) -> None:
    """Lampu gantung bertingkat; z = 0 di titik gantung, ke bawah."""
    s.putar([(0.02, -1.2), (0.02, 0)], 6, "emas")
    for k, z in ((1.0, -1.75), (0.66, -1.35), (0.36, -1.0)):
        r = jari * k
        s.putar([(r, z), (r, z + 0.1)], sisi, "emas")
        s.putar([(r * 0.86, z - 0.18), (r * 0.98, z - 0.04)], sisi, "lampu")
    s.putar([(0.0, -2.05), (jari * 0.3, -1.95), (jari * 0.88, -1.8)], sisi, "lampu")


def lampu_dinding_hijr(s: Susunan) -> None:
    """Lentera kecil di atas dinding Hijr."""
    s.putar([(0.13, 0), (0.13, 0.08), (0.05, 0.14), (0.05, 0.5), (0.12, 0.56)], 10, "emas")
    s.putar([(0.12, 0.56), (0.17, 0.75), (0.17, 1.0), (0.12, 1.1)], 10, "lampu")
    s.putar([(0.19, 1.1), (0.16, 1.18), (0.05, 1.34), (0.0, 1.5)], 10, "emas")


def tangga(
    s: Susunan, lebar: float, naik: float, anak: int, injakan: float, bahan="marmer"
) -> None:
    """Tangga lurus ke arah +y, kaki di asal."""
    t = naik / anak
    w = lebar / 2
    for i in range(anak):
        y = i * injakan
        s.poligon([(-w, y, i * t), (w, y, i * t), (w, y, (i + 1) * t), (-w, y, (i + 1) * t)], bahan)
        s.poligon(
            [
                (-w, y, (i + 1) * t),
                (w, y, (i + 1) * t),
                (w, y + injakan, (i + 1) * t),
                (-w, y + injakan, (i + 1) * t),
            ],
            bahan,
        )


def bintang(titik: int, luar: float, dalam: float) -> np.ndarray:
    a = np.arange(2 * titik) * math.pi / titik + math.pi / 2
    r = np.where(np.arange(2 * titik) % 2 == 0, luar, dalam)
    return np.column_stack([r * np.cos(a), r * np.sin(a)])
