"""Hiasan bangunan: langkan, muqarnas, roset, bingkai lengkung, rusuk kubah, tiang lampu.

Semuanya motif geometris tanpa huruf (docs/adab.md) dan rekonstruksi tingkat C: susunannya mengikuti
gaya bangunannya, bukan ukuran bersumber. Muka depan menghadap y negatif seperti di kit/unsur.py.
"""

import itertools
import math

from kit import unsur
from kit.mesh import Susunan


def kotak_depan(s: Susunan, x0, x1, z0, z1, y0, y1, bahan: str) -> None:
    """Kotak yang menempel di dinding: tanpa sisi belakang. y0 lebih ke depan dari y1."""
    s.poligon([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], bahan)
    s.poligon([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], bahan)
    s.poligon([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], bahan)
    s.poligon([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], bahan)
    s.poligon([(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)], bahan)


def langkan(
    s: Susunan, lebar: float, y: float, z: float, tinggi: float, jarak=0.42, bahan="marmer"
) -> None:
    """Pagar serambi: ambang, pegangan, dan jeruji batu berpenampang belah ketupat."""
    w = lebar / 2
    s.kotak(-w, y - 0.13, z, w, y + 0.13, z + 0.16, bahan, bawah=False)
    s.kotak(-w, y - 0.15, z + tinggi - 0.14, w, y + 0.15, z + tinggi, bahan)
    n = max(2, round(lebar / jarak))
    for i in range(n):
        x = -w + (i + 0.5) * lebar / n
        r, a, b = 0.075, z + 0.16, z + tinggi - 0.14
        t = (a + b) / 2
        for r0, z0, r1, z1 in ((r * 0.6, a, r * 1.35, t), (r * 1.35, t, r * 0.6, b)):
            alas = [(x - r0, y, z0), (x, y - r0, z0), (x + r0, y, z0), (x, y + r0, z0)]
            atas = [(x - r1, y, z1), (x, y - r1, z1), (x + r1, y, z1), (x, y + r1, z1)]
            for k in range(4):
                j = (k + 1) % 4
                s.poligon([alas[k], alas[j], atas[j], atas[k]], bahan)


def muqarnas(
    s: Susunan,
    lebar: float,
    y: float,
    z: float,
    tinggi: float,
    tonjol: float,
    *,
    tingkat=2,
    sel=0.6,
    bahan="marmer",
) -> None:
    """Pelipit bertingkat: tiap tingkat berupa deret ceruk runcing yang maju melewati tingkat di bawahnya."""
    n = max(2, round(lebar / sel))
    w = lebar / n
    for t in range(tingkat):
        z0, z1 = z + tinggi * t / tingkat, z + tinggi * (t + 1) / tingkat
        y0, y1 = y - tonjol * t / tingkat, y - tonjol * (t + 1) / tingkat
        geser = 0.5 * (t % 2)
        for i in range(n + (t % 2)):
            a = max(-lebar / 2, -lebar / 2 + (i - geser) * w)
            b = min(lebar / 2, -lebar / 2 + (i + 1 - geser) * w)
            m = (a + b) / 2
            # Ceruk: ujungnya mundur di bawah, melebar rata di atas.
            s.poligon([(a, y1, z1), (a, y0, z0), (m, y0, z0 + (z1 - z0) * 0.62)], bahan)
            s.poligon([(b, y0, z0), (b, y1, z1), (m, y0, z0 + (z1 - z0) * 0.62)], bahan)
            s.poligon([(a, y1, z1), (m, y0, z0 + (z1 - z0) * 0.62), (b, y1, z1)], bahan)
    s.poligon(
        [(-lebar / 2, y - tonjol, z + tinggi), (lebar / 2, y - tonjol, z + tinggi), (lebar / 2, y, z + tinggi), (-lebar / 2, y, z + tinggi)],
        bahan,
    )  # fmt: skip


def roset(
    s: Susunan, x: float, y: float, z: float, r: float, bahan="batu-krem", tepi="marmer"
) -> None:
    """Medali bintang segi delapan di dalam cincin."""
    n = 16
    luar = [
        (x + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n))
        for i in range(n)
    ]
    dalam = [(x + (a - x) * 0.8, z + (b - z) * 0.8) for a, b in luar]
    for i in range(n):
        j = (i + 1) % n
        s.poligon([(luar[i][0], y, luar[i][1]), (luar[j][0], y, luar[j][1]), (dalam[j][0], y - 0.07, dalam[j][1]), (dalam[i][0], y - 0.07, dalam[i][1])], tepi)  # fmt: skip
    b = [(x + float(p) * r * 0.74, z + float(q) * r * 0.74) for p, q in unsur.bintang(8, 1, 0.62)]
    for i in range(16):
        p, q = b[i], b[(i + 1) % 16]
        s.poligon([(p[0], y - 0.01, p[1]), (q[0], y - 0.01, q[1]), (x, y - 0.11, z)], bahan)


def bingkai_lengkung(
    s: Susunan,
    bukaan: float,
    pangkal: float,
    runcing: float,
    y: float,
    *,
    lebar=0.2,
    maju=0.12,
    ruas=6,
    bahan="marmer",
) -> None:
    """Pelipit yang mengikuti kaki dan busur bukaan, menonjol dari dinding."""
    dalam = unsur.garis_lengkung(bukaan, pangkal, runcing, ruas)
    luar = unsur.garis_lengkung(bukaan + 2 * lebar, pangkal, runcing * bukaan / (bukaan + 2 * lebar) + lebar / (bukaan + 2 * lebar), ruas)  # fmt: skip
    for i in range(len(dalam) - 1):
        a, b, p, q = dalam[i], dalam[i + 1], luar[i + 1], luar[i]
        s.poligon([(a[0], y - maju, a[1]), (q[0], y - maju, q[1]), (p[0], y - maju, p[1]), (b[0], y - maju, b[1])], bahan)  # fmt: skip
        s.poligon([(q[0], y - maju, q[1]), (q[0], y, q[1]), (p[0], y, p[1]), (p[0], y - maju, p[1])], bahan)  # fmt: skip
        s.poligon([(a[0], y, a[1]), (a[0], y - maju, a[1]), (b[0], y - maju, b[1]), (b[0], y, b[1])], bahan)  # fmt: skip


def tiang_semu(
    s: Susunan, x: float, y: float, tinggi: float, jari: float, bahan="marmer", sisi=6
) -> None:
    """Kolom ramping yang menempel di sisi bukaan, dengan kepala emas."""
    s.kotak(
        x - jari * 1.5,
        y - jari * 1.5,
        0,
        x + jari * 1.5,
        y + jari * 1.5,
        jari * 1.6,
        bahan,
        bawah=False,
    )
    s.putar([(jari, jari * 1.6), (jari * 0.9, tinggi - jari * 3)], sisi, bahan, pusat=(x, y))
    s.putar([(jari * 0.95, tinggi - jari * 3), (jari * 1.15, tinggi - jari * 2.6), (jari * 1.7, tinggi - jari)], sisi, "emas", pusat=(x, y))  # fmt: skip
    s.kotak(
        x - jari * 1.8, y - jari * 1.8, tinggi - jari, x + jari * 1.8, y + jari * 1.8, tinggi, bahan
    )


def panel_atas(
    s: Susunan,
    bukaan: float,
    pangkal: float,
    runcing: float,
    ambang: float,
    y: float,
    bahan="perunggu",
    ruas=8,
) -> None:
    """Kerawang yang menutup lengkungan di atas ambang pintu."""
    g = [p for p in unsur.garis_lengkung(bukaan, pangkal, runcing, ruas) if p[1] >= pangkal - 1e-6]
    s.poligon(
        [(-bukaan / 2, y, ambang), (bukaan / 2, y, ambang), *((x, y, z) for x, z in g)], bahan
    )
    kotak_depan(
        s, -bukaan / 2, bukaan / 2, ambang - 0.3, ambang + 0.45, y - 0.35, y + 0.1, "marmer"
    )


def rusuk(
    s: Susunan,
    jari: float,
    tinggi: float,
    z: float,
    *,
    banyak=16,
    ruas=8,
    lancip=0.3,
    bahan="emas",
    tebal=0.011,
) -> None:
    """Rusuk tegak dan dua gelang di permukaan kubah."""
    p = unsur.profil_kubah(jari * 1.006, tinggi * 1.004, ruas, lancip)[:-1]
    w = jari * tebal
    for k in range(banyak):
        a = 2 * math.pi * k / banyak
        c, d = math.cos(a), math.sin(a)
        for (r0, h0), (r1, h1) in itertools.pairwise(p):
            q = lambda r, h, g, c=c, d=d: (c * r - d * g, d * r + c * g, z + h)
            l0, l1 = min(w, r0 * 0.3), min(w, r1 * 0.3)
            s.poligon(
                [q(r0, h0, -l0), q(r0 * 1.02, h0, 0), q(r1 * 1.02, h1, 0), q(r1, h1, -l1)], bahan
            )
            s.poligon(
                [q(r0 * 1.02, h0, 0), q(r0, h0, l0), q(r1, h1, l1), q(r1 * 1.02, h1, 0)], bahan
            )
    s.putar(
        [(jari * 1.0, z), (jari * 1.045, z + jari * 0.02), (jari * 1.02, z + jari * 0.06)],
        banyak * 2,
        bahan,
        halus=False,
    )


def jendela_tambur(s: Susunan, jari: float, tinggi: float, banyak: int) -> None:
    """Deretan jendela lengkung dan tiang semu di sekeliling tambur kubah."""
    w = 2 * math.pi * jari / banyak
    b = w * 0.46
    g = unsur.garis_lengkung(b, tinggi * 0.4, 0.75, 4)
    for k in range(banyak):
        a = 2 * math.pi * (k + 0.5) / banyak
        t = Susunan()
        t.poligon([(x, 0, z + tinggi * 0.14) for x, z in g], "perunggu")
        bingkai_lengkung(t, b, tinggi * 0.4, 0.75, 0.02, lebar=b * 0.13, maju=0.12, ruas=4)
        s.gabung(
            t, (jari * 1.075 * math.cos(a), jari * 1.075 * math.sin(a), 0), putar_z=a + math.pi / 2
        )
        m = 2 * math.pi * k / banyak
        s.putar([(w * 0.07, 0), (w * 0.07, tinggi * 0.82)], 5, "marmer", pusat=(jari * 1.07 * math.cos(m), jari * 1.07 * math.sin(m)))  # fmt: skip


def cincin_gigi(
    s: Susunan, r0: float, r1: float, z0: float, z1: float, gigi: int, bahan="marmer", tingkat=3
) -> None:
    """Penyangga balkon menara: tingkat-tingkat bergerigi yang makin melebar ke atas."""
    for t in range(tingkat):
        a, b = r0 + (r1 - r0) * t / tingkat, r0 + (r1 - r0) * (t + 1) / tingkat
        za, zb = z0 + (z1 - z0) * t / tingkat, z0 + (z1 - z0) * (t + 1) / tingkat
        baris = []
        for z, r, dalam in ((za, a, 1.0), (za + (zb - za) * 0.72, b, 0.93), (zb, b, 1.0)):
            baris.append(
                [
                    (r * (dalam if (i + t) % 2 else 1) * math.cos(math.pi * i / gigi), r * (dalam if (i + t) % 2 else 1) * math.sin(math.pi * i / gigi), z)
                    for i in range(2 * gigi)
                ]
            )  # fmt: skip
        s.kulit(baris, bahan, tutup_u=True, halus=False)


def beralur(s: Susunan, profil, alur: int, bahan: str, dalam=0.94) -> None:
    """Badan menara beralur tegak."""
    baris = [
        [
            (r * (dalam if i % 2 else 1) * math.cos(math.pi * i / alur), r * (dalam if i % 2 else 1) * math.sin(math.pi * i / alur), z)
            for i in range(2 * alur)
        ]
        for r, z in profil
    ]  # fmt: skip
    s.kulit(baris, bahan, tutup_u=True, halus=False)


def tiang_lampu(s: Susunan, tinggi: float, kepala=4) -> None:
    """Tiang lampu pelataran: alas batu, batang perunggu, dan kepala lampu."""
    s.kotak(-0.42, -0.42, 0, 0.42, 0.42, 0.7, "marmer", bawah=False)
    s.putar([(0.2, 0.7), (0.24, 0.95), (0.13, 1.2), (0.09, tinggi - 0.6), (0.16, tinggi - 0.5), (0.05, tinggi + 0.5), (0, tinggi + 0.7)], 8, "perunggu")  # fmt: skip
    for k in range(kepala):
        a = 2 * math.pi * k / kepala
        c, d = math.cos(a), math.sin(a)
        r, z0, z1, b = 0.05, tinggi - 0.28, tinggi - 0.2, "perunggu"
        s.poligon([(-d * r, c * r, z1), (d * r, -c * r, z1), (c * 1.2 + d * r, d * 1.2 - c * r, z1), (c * 1.2 - d * r, d * 1.2 + c * r, z1)], b)  # fmt: skip
        s.poligon([(d * r, -c * r, z0), (-d * r, c * r, z0), (c * 1.2 - d * r, d * 1.2 + c * r, z0), (c * 1.2 + d * r, d * 1.2 - c * r, z0)], b)  # fmt: skip
        p = (c * 1.2, d * 1.2)
        s.putar(
            [(0.0, tinggi - 0.62), (0.2, tinggi - 0.5), (0.26, tinggi - 0.24)], 8, "lampu", pusat=p
        )
        s.putar(
            [(0.3, tinggi - 0.24), (0.22, tinggi - 0.1), (0, tinggi + 0.05)], 8, "perunggu", pusat=p
        )
