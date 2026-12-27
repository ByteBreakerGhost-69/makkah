"""Tiga belas menara. Profil bertingkat dari OpenStreetMap, tinggi dari data/ukuran.json."""

import math

from kit import hias, unsur
from kit.mesh import Susunan
from landmarks.dasar import DENAH, Instans, bersihkan, ekspor

DELAPAN = math.pi / 8
"""Segi delapan dengan sisi, bukan sudut, menghadap sumbu."""
LAMA = {"alas": 21.0, "puncak": 89.0}
BARU = {"alas": 35.5, "puncak": 137.5}


def balkon(s: Susunan, r0: float, r1: float, z: float, h: float, sisi=16) -> None:
    """Balkon muazin di atas pelipit bertingkat (muqarnas disederhanakan), dengan pagar."""
    hias.cincin_gigi(s, r0, r1, z - h * 1.5, z, sisi, tingkat=4)
    s.putar([(r1, z), (r1, z + 0.35), (r1 * 0.98, z + 0.35)], sisi, "marmer", halus=False)
    s.putar([(r1 * 0.965, z + 0.35), (r1 * 0.965, z + 1.15)], sisi, "perunggu", halus=False)
    s.putar(
        [(r1 * 0.99, z + 1.15), (r1 * 0.99, z + 1.3), (r1 * 0.94, z + 1.3)],
        sisi,
        "marmer",
        halus=False,
    )
    s.putar(
        [(r1 * 0.94, z + 1.3), (r1 * 0.94, z + 0.1), (r0 * 0.8, z + 0.1)],
        sisi,
        "marmer",
        halus=False,
    )


def ceruk(s: Susunan, r: float, z: float, tinggi: float, lebar: float) -> None:
    """Jendela lengkung sempit di delapan sisi badan."""
    garis = unsur.garis_lengkung(lebar, tinggi - lebar, 0.8, 4)
    for i in range(8):
        a = i * math.pi / 4
        c, d = math.cos(a), math.sin(a)
        rr = r * math.cos(math.pi / 8) + 0.03
        s.poligon([(c * rr - d * x, d * rr + c * x, z + h) for x, h in garis][::1], "perunggu")


def lama(skala_z: float, skala_r: float) -> Susunan:
    """Menara gerbang lama: alas persegi delapan, dua balkon, leher, kubah, bulan sabit."""
    s = Susunan()
    z = lambda h: (h - LAMA["alas"]) * skala_z
    r = lambda v: v * skala_r
    s.kotak(-r(4.6), -r(4.6), -21, r(4.6), r(4.6), z(24.5), "marmer-abu", bawah=False)
    s.putar(
        [(r(4.75), z(24.5)), (r(4.75), z(25.2)), (r(3.7), z(26.6))],
        8,
        "marmer",
        halus=False,
        putaran=DELAPAN,
    )
    s.putar(
        [(r(3.7), z(26.6)), (r(3.7), z(39)), (r(3.9), z(39)), (r(3.9), z(39.8)), (r(3.7), z(40.2))],
        8,
        "marmer-abu",
        halus=False,
        putaran=DELAPAN,
    )
    # Badan diteruskan sampai penyangga balkon.
    s.putar([(r(3.7), z(40.2)), (r(3.7), z(43))], 8, "marmer-abu", halus=False, putaran=DELAPAN)
    ceruk(s, r(3.7), z(28.5), z(37) - z(28.5), r(1.35))
    balkon(s, r(3.7), r(5.3), z(43), 1.9)
    s.putar([(r(3.0), z(43)), (r(3.0), z(47.5))], 8, "batu-krem", halus=False, putaran=DELAPAN)
    ceruk(s, r(3.0), z(43.4), z(47) - z(43.4), r(1.2))
    s.putar(
        [(r(3.2), z(47.5)), (r(5.0), z(49.3)), (r(5.0), z(49.9)), (r(3.0), z(51.4))],
        16,
        "marmer",
        halus=False,
    )
    hias.beralur(s, [(r(2.95), z(51.2)), (r(2.8), z(68))], 16, "marmer-abu")
    s.putar(
        [(r(2.8), z(68)), (r(3.0), z(69)), (r(3.3), z(70.8)), (r(2.9), z(72.9))],
        16,
        "marmer",
        halus=False,
    )
    for i in range(1, 6):
        t = z(51.2) + (z(68) - z(51.2)) * i / 6
        s.putar(
            [(r(2.95), t - 0.1), (r(3.12), t), (r(3.12), t + 0.4), (r(2.95), t + 0.5)],
            16,
            "marmer",
            halus=False,
        )
        s.putar([(r(3.14), t + 0.14), (r(3.14), t + 0.26)], 16, "emas", halus=False)
    balkon(s, r(2.9), r(4.1), z(72.9), 1.5)
    s.putar([(r(1.8), z(72.9)), (r(1.8), z(76.9))], 12, "batu-krem", halus=False)
    s.putar(
        [(r(1.8), z(76.2)), (r(3.1), z(77.4)), (r(3.1), z(77.8)), (r(1.8), z(78.8))],
        16,
        "marmer",
        halus=False,
    )
    s.putar([(r(1.55), z(78.8)), (r(1.55), z(81.2)), (r(1.8), z(81.6))], 12, "marmer", halus=False)
    s.putar(
        [(rr, z(81.6) + h) for rr, h in unsur.profil_kubah(r(1.75), z(84.3) - z(81.6), 6, 0.9)],
        16,
        "plester",
    )
    unsur.pucuk(s, z(84.2), (z(89) - z(84.2)) / unsur.PUCUK_TINGGI, sisi=10)
    return s


def baru(skala_z: float) -> Susunan:
    """Menara perluasan ketiga: badan ramping dengan dua ruang lentera berkolom."""
    s = Susunan()
    z = lambda h: (h - BARU["alas"]) * skala_z
    s.kotak(-5.6, -5.6, -35.5, 5.6, 5.6, z(38), "marmer-abu", bawah=False)
    s.putar([(5.9, z(38)), (5.9, z(39)), (5.0, z(41))], 8, "marmer", halus=False, putaran=DELAPAN)
    s.putar(
        [(5.0, z(41)), (5.0, z(54.6)), (5.3, z(54.8)), (5.3, z(56.1)), (5.0, z(56.4))],
        8,
        "marmer-abu",
        halus=False,
        putaran=DELAPAN,
    )
    s.putar([(5.0, z(56.4)), (5.0, z(60.1))], 8, "marmer-abu", halus=False, putaran=DELAPAN)
    s.putar([(3.95, z(103.7)), (3.9, z(107.3))], 16, "batu-krem", halus=False)
    ceruk(s, 5.0, z(42.5), z(53.5) - z(42.5), 1.9)
    balkon(s, 5.0, 7.3, z(60.1), 2.6)
    for z0, z1, r_inti, r_kolom in ((60.1, 69.2, 2.3, 3.35), (107.3, 114.6, 1.5, 2.55)):
        s.putar([(r_inti, z(z0)), (r_inti, z(z1))], 8, "batu-krem", halus=False)
        for i in range(8):
            a = i * math.pi / 4 + DELAPAN
            k = Susunan()
            unsur.kolom(k, z(z1) - z(z0), 0.27 if z0 < 80 else 0.2, 8)
            s.gabung(k, (r_kolom * math.cos(a), r_kolom * math.sin(a), z(z0)))
    s.putar(
        [(3.9, z(69.2)), (3.9, z(70.9)), (6.0, z(73.4)), (6.0, z(74.2)), (3.9, z(75.8))],
        16,
        "marmer",
        halus=False,
    )
    s.putar(
        [(3.75, z(99.6)), (3.95, z(100)), (3.95, z(103.7))],
        16,
        "batu-krem",
        halus=False,
    )
    hias.beralur(s, [(4.0, z(75.8)), (3.8, z(99.6))], 18, "batu-krem")
    for h in (79.4, 83.5, 87.6, 91.7, 95.8):
        s.putar(
            [(3.9, z(h) - 0.15), (4.15, z(h)), (4.15, z(h) + 0.6), (3.9, z(h) + 0.75)],
            18,
            "marmer",
            halus=False,
        )
        s.putar([(4.18, z(h) + 0.22), (4.18, z(h) + 0.38)], 18, "emas", halus=False)
    balkon(s, 3.9, 5.2, z(107.3), 2.0)
    s.putar(
        [(2.9, z(114.6)), (2.9, z(115.6)), (4.1, z(117.2)), (4.1, z(117.8)), (2.4, z(119.4))],
        16,
        "marmer",
        halus=False,
    )
    s.putar(
        [(2.4, z(119.4)), (2.7, z(119.9)), (2.7, z(122.2)), (2.1, z(122.8)), (2.1, z(124.5))],
        16,
        "marmer",
        halus=False,
    )
    s.putar(
        [(rr, z(124.5) + h) for rr, h in unsur.profil_kubah(2.15, z(129.2) - z(124.5), 7, 0.9)],
        16,
        "plester",
    )
    unsur.pucuk(s, z(129), (z(137.5) - z(129)) / unsur.PUCUK_TINGGI, sisi=10)
    return s


def bangun() -> dict:
    bersihkan()
    jenis: dict = {}
    for m in DENAH["menara"]:
        kunci = m["jenis"]
        if kunci not in jenis:
            if kunci == "perluasan":
                jenis[kunci] = (Instans(kunci, baru((m["tinggi"] - 35.5) / (137.5 - 35.5))), 35.5)
            else:
                k = (m["tinggi"] - 21) / (89 - 21)
                # Menara yang lebih tinggi ikut melebar sedikit supaya tidak tampak seperti jarum.
                jenis[kunci] = (Instans(kunci, lama(k, 1 + (k - 1) * 0.4)), 21.0)
        i, z = jenis[kunci]
        i.taruh(*m["pusat"], z, m["putar"])
    for i, _ in jenis.values():
        i.wujudkan()
    return ekspor("menara")
