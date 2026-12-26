"""Ka'bah, Syadzarwan, Hijr Ismail, dan Maqam Ibrahim (PRD-23, PRD-24).

Setiap ukuran dari data/ukuran.json. Angka di HIASAN hanya membentuk detail kecil yang tidak punya
sumber ukuran, dan seluruhnya tingkat C.
"""

import math

import numpy as np

from kit.mesh import Susunan
from kit.unsur import lampu_dinding_hijr, pucuk
from landmarks.dasar import DENAH, bersihkan, ekspor
from ukuran import ukuran

HIASAN = {
    "sudut_kain": 0.16,
    "kain_menjuntai": 0.05,
    "parapet": 0.55,
    "talang_panjang": 1.6,
    "talang_lebar": 0.28,
    "sitarah_lebar_lebih": 1.35,
    "sitarah_atas": 8.75,
    "bingkai_hajar": (0.36, 0.46),
    "jarak_cincin": 0.95,
}
URUT = ("hajar_aswad", "iraqi", "syami", "yamani")


def geser_keluar(sudut: np.ndarray, d: float) -> np.ndarray:
    hasil = []
    for i in range(4):
        a, b, c = sudut[i - 1], sudut[i], sudut[(i + 1) % 4]
        e1, e2 = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b)
        n1, n2 = np.array([e1[1], -e1[0]]), np.array([e2[1], -e2[0]])
        hasil.append(b + d * (n1 + n2) / (1 + n1 @ n2))
    return np.array(hasil)


def cincin_bulat(sudut: np.ndarray, d: float, r: float, ruas=5):
    """Keliling dengan sudut membulat. Mengembalikan titik dan panjang tiap titik dari sudut awal."""
    p = geser_keluar(sudut, d)
    titik, u = [], []
    for i in range(4):
        a, b, c = p[i - 1], p[i], p[(i + 1) % 4]
        e1, e2 = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b)
        # u dihitung ulang tiap sisi supaya pola hizam simetris terhadap tengah sisi.
        for k in range(ruas):
            t = k / (ruas - 1)
            m = (1 - t) ** 2 * (b - e1 * r) + 2 * t * (1 - t) * b + t * t * (b + e2 * r)
            titik.append(m)
            u.append((i, float((m - b) @ e2)) if t >= 0.5 else (i - 1, float((m - a) @ e1)))
    return np.array(titik), u


def kaaba(s: Susunan) -> None:
    sudut = np.array([DENAH["kaaba"]["sudut"][n] for n in URUT])
    tinggi = ukuran("kaaba.tinggi")
    alas, tonjol = ukuran("kaaba.syadzarwan_tinggi"), ukuran("kaaba.syadzarwan_tonjolan")
    r = HIASAN["sudut_kain"]

    # Kain mengembang sedikit di bawah karena menutupi syadzarwan yang miring.
    z = np.array([alas, alas + 0.5, alas + 1.4, 3.2, 5, 7, 8.6, 10, 11.6, tinggi - 0.05, tinggi])
    lebar = HIASAN["kain_menjuntai"] + 0.12 * np.exp(-(z - alas) / 0.7)
    lebar[-1] -= 0.04
    kisi, u = [], None
    for h, d in zip(z, lebar, strict=True):
        titik, u = cincin_bulat(sudut, float(d), r)
        kisi.append([(x, y, h) for x, y in titik])
    kisi = np.array(kisi)
    n = kisi.shape[1]
    sisi = [float(np.linalg.norm(sudut[(i + 1) % 4] - sudut[i])) for i in range(4)]
    for i in range(len(z) - 1):
        for j in range(n):
            k = (j + 1) % n
            muka = u[k][0] % 4
            uj = u[j][1] if u[j][0] % 4 == muka else u[j][1] - sisi[u[j][0] % 4]
            uk = u[k][1]
            # Sisi disimpan di bilangan ratusan: 100 * nomor sisi + meter dari tengah sisi.
            t = [100 * (muka + 1) + a - sisi[muka] / 2 for a in (uj, uk)]
            s.poligon(
                [kisi[i, j], kisi[i, k], kisi[i + 1, k], kisi[i + 1, j]],
                "kiswah",
                [(t[0], z[i]), (t[1], z[i]), (t[1], z[i + 1]), (t[0], z[i + 1])],
            )
            s.halus[-1] = True

    # Atap marmer lebih rendah dari bibir dinding.
    bibir = geser_keluar(sudut, -0.35)
    atas, _ = cincin_bulat(sudut, float(lebar[-1]), r)
    dalam, _ = cincin_bulat(sudut, -0.35, 0.02)
    for j in range(n):
        k = (j + 1) % n
        s.poligon(
            [(*atas[j], tinggi), (*atas[k], tinggi), (*dalam[k], tinggi), (*dalam[j], tinggi)],
            "kiswah",
            [(0, 0)] * 4,
        )
    dasar = tinggi - HIASAN["parapet"]
    for i in range(4):
        a, b = bibir[i], bibir[(i + 1) % 4]
        s.poligon([(*b, dasar), (*a, dasar), (*a, tinggi), (*b, tinggi)], "marmer")
    s.poligon([(*p, dasar) for p in bibir], "marmer")

    syadzarwan(s, sudut, alas, tonjol)
    pintu(s, sudut)
    talang(s, sudut, tinggi)
    hajar_aswad(s, sudut)


def syadzarwan(s: Susunan, sudut, tinggi: float, tonjol: float) -> None:
    """Alas marmer miring di kaki dinding, dengan cincin pengikat kain."""
    bawah, tengah, atas = (
        geser_keluar(sudut, tonjol),
        geser_keluar(sudut, tonjol * 0.92),
        geser_keluar(sudut, 0.0),
    )
    for i in range(4):
        k = (i + 1) % 4
        s.poligon(
            [
                (*bawah[i], 0),
                (*bawah[k], 0),
                (*tengah[k], tinggi * 0.45),
                (*tengah[i], tinggi * 0.45),
            ],
            "marmer",
        )
        s.poligon(
            [
                (*tengah[i], tinggi * 0.45),
                (*tengah[k], tinggi * 0.45),
                (*atas[k], tinggi),
                (*atas[i], tinggi),
            ],
            "marmer",
        )
        e = (bawah[k] - bawah[i]) / np.linalg.norm(bawah[k] - bawah[i])
        luar = np.array([e[1], -e[0]])
        panjang = np.linalg.norm(bawah[k] - bawah[i])
        n = int(panjang / HIASAN["jarak_cincin"])
        for j in range(n):
            p = bawah[i] + e * (j + 0.5) * panjang / n - luar * tonjol * 0.45
            cincin_logam(s, p, e, luar, tinggi * 0.78)


def cincin_logam(s: Susunan, p, e, luar, z: float, jari=0.055, tebal=0.012) -> None:
    """Cincin tegak kecil; 8 x 4 ruas."""
    kisi = []
    for i in range(5):
        a = i / 4 * 2 * math.pi
        baris = []
        for j in range(8):
            b = j / 8 * 2 * math.pi
            r = jari + tebal * math.cos(a)
            q = p + e * r * math.cos(b) + luar * tebal * math.sin(a)
            baris.append((q[0], q[1], z + r * math.sin(b)))
        kisi.append(baris)
    s.kulit(kisi, "emas", tutup_u=True)


def pintu(s: Susunan, sudut) -> None:
    """Pintu emas dan sitarah di sisi Hajar Aswad ke Iraqi."""
    a, b = sudut[0], sudut[1]
    e = (b - a) / np.linalg.norm(b - a)
    luar = np.array([e[1], -e[0]])
    tengah = float((np.array(DENAH["pintu"]) - a) @ e)
    w, h = ukuran("kaaba.pintu_lebar"), ukuran("kaaba.pintu_tinggi")
    ambang = ukuran("kaaba.lantai_dalam_di_atas_mataf")

    def panel(x0, x1, z0, z1, maju, bahan, uv=None):
        q = [a + e * x + luar * maju for x in (x0, x1)]
        s.poligon([(*q[0], z0), (*q[1], z0), (*q[1], z1), (*q[0], z1)], bahan, uv)

    def balok(x0, x1, z0, z1, m0, m1, bahan):
        panel(x0, x1, z0, z1, m1, bahan)
        p = [a + e * x for x in (x0, x1)]
        i, o = luar * m0, luar * m1
        s.poligon(
            [(*(p[0] + i), z0), (*(p[0] + o), z0), (*(p[0] + o), z1), (*(p[0] + i), z1)], bahan
        )
        s.poligon(
            [(*(p[1] + o), z0), (*(p[1] + i), z0), (*(p[1] + i), z1), (*(p[1] + o), z1)], bahan
        )
        s.poligon(
            [(*(p[0] + o), z1), (*(p[1] + o), z1), (*(p[1] + i), z1), (*(p[0] + i), z1)], bahan
        )
        s.poligon(
            [(*(p[0] + i), z0), (*(p[1] + i), z0), (*(p[1] + o), z0), (*(p[0] + o), z0)], bahan
        )

    x0, x1 = tengah - w / 2, tengah + w / 2
    m = HIASAN["kain_menjuntai"]
    # Kusen, lalu dua daun pintu berpanel.
    balok(x0 - 0.16, x1 + 0.16, ambang - 0.14, ambang + h + 0.18, m - 0.02, m + 0.05, "emas")
    for k in (0, 1):
        d0 = x0 + k * w / 2 + 0.015
        d1 = d0 + w / 2 - 0.03
        balok(d0, d1, ambang, ambang + h, m + 0.04, m + 0.075, "emas")
        # Panel berukir digambar shader: u dari tengah daun pintu, v dari ambang.
        c = (d0 + d1) / 2
        panel(
            d0 + 0.03,
            d1 - 0.03,
            ambang + 0.03,
            ambang + h - 0.03,
            m + 0.078,
            "pintu",
            [
                (d0 + 0.03 - c, 0.03),
                (d1 - 0.03 - c, 0.03),
                (d1 - 0.03 - c, h - 0.03),
                (d0 + 0.03 - c, h - 0.03),
            ],
        )
    # Sitarah menggantung dari hizam sampai bibir atas pintu dan mengapit kedua sisinya.
    lebih = HIASAN["sitarah_lebar_lebih"] / 2
    sx0, sx1, sz1 = x0 - lebih, x1 + lebih, HIASAN["sitarah_atas"]
    atas_pintu = ambang + h + 0.2

    def kain(xa, xb, za, zb):
        # Nomor sisi 500 menandai pola sitarah di shader.
        c = 500 - tengah
        panel(
            xa,
            xb,
            za,
            zb,
            m + 0.035,
            "kiswah",
            [(c + xa, za), (c + xb, za), (c + xb, zb), (c + xa, zb)],
        )

    kain(sx0, sx1, atas_pintu, sz1)
    kain(sx0, x0 - 0.16, ambang - 0.3, atas_pintu)
    kain(x1 + 0.16, sx1, ambang - 0.3, atas_pintu)


def talang(s: Susunan, sudut, tinggi: float) -> None:
    """Mizab emas di tengah atas sisi Hijr."""
    a, b = sudut[1], sudut[2]
    e = (b - a) / np.linalg.norm(b - a)
    luar = np.array([e[1], -e[0]])
    c = (a + b) / 2
    w, p = HIASAN["talang_lebar"] / 2, HIASAN["talang_panjang"]
    z0, z1 = tinggi - 0.42, tinggi - 0.14

    def t(x, m, z):
        q = c + e * x + luar * m
        return (q[0], q[1], z)

    for x, arah in ((-w, 1), (w, -1)):
        q = [t(x, 0, z0), t(x, 0, z1), t(x, p, z1 - 0.1), t(x, p, z0 - 0.12)]
        s.poligon(q if arah > 0 else q[::-1], "emas")
        d = x * 0.72
        q = [t(d, 0, z0 + 0.04), t(d, 0, z1), t(d, p, z1 - 0.1), t(d, p, z0 - 0.08)]
        s.poligon(q[::-1] if arah > 0 else q, "emas")
        s.poligon([t(x, 0, z1), t(d, 0, z1), t(d, p, z1 - 0.1), t(x, p, z1 - 0.1)][::-arah], "emas")
    s.poligon([t(-w, 0, z0), t(-w, p, z0 - 0.12), t(w, p, z0 - 0.12), t(w, 0, z0)], "emas")
    s.poligon(
        [
            t(-w * 0.72, 0, z0 + 0.04),
            t(w * 0.72, 0, z0 + 0.04),
            t(w * 0.72, p, z0 - 0.08),
            t(-w * 0.72, p, z0 - 0.08),
        ],
        "emas",
    )
    # Lidah lebar di ujung.
    s.poligon(
        [
            t(-w * 1.5, p, z0 - 0.55),
            t(w * 1.5, p, z0 - 0.55),
            t(w * 1.5, p, z0 - 0.08),
            t(-w * 1.5, p, z0 - 0.08),
        ][::-1],
        "emas",
    )
    s.poligon(
        [
            t(-w * 1.5, p, z0 - 0.55),
            t(w * 1.5, p, z0 - 0.55),
            t(w * 1.5, p, z0 - 0.08),
            t(-w * 1.5, p, z0 - 0.08),
        ],
        "emas",
    )


def hajar_aswad(s: Susunan, sudut) -> None:
    """Bingkai perak lonjong di sudut timur, menghadap keluar sudut."""
    p = sudut[0]
    luar = p / np.linalg.norm(p)
    e = np.array([-luar[1], luar[0]])
    z = ukuran("kaaba.hajar_aswad_tinggi")
    a, b = HIASAN["bingkai_hajar"]
    # Penampang cincin: melebar dari dinding, membulat, lalu masuk ke cekungan.
    penampang = [
        (1.05, -0.12),
        (1.03, 0.02),
        (0.95, 0.1),
        (0.8, 0.135),
        (0.62, 0.12),
        (0.5, 0.06),
        (0.42, -0.02),
        (0.36, -0.08),
    ]
    n = 28
    kisi = []
    for k, maju in penampang:
        baris = []
        for j in range(n):
            t = j / n * 2 * math.pi
            q = p + e * a * k * math.cos(t) + luar * (maju + 0.1)
            baris.append((q[0], q[1], z + b * k * math.sin(t)))
        kisi.append(baris)
    s.kulit(kisi, "perak", tutup_u=True)
    s.poligon([kisi[-1][j] for j in range(n)], "batu-hajar")
    # Lubang di kain di belakang bingkai.
    cakram = [p + e * a * 1.35 * math.cos(j / n * 2 * math.pi) + luar * 0.0 for j in range(n)]
    s.poligon(
        [
            (
                q[0] + luar[0] * 0.02,
                q[1] + luar[1] * 0.02,
                z + b * 1.3 * math.sin(j / n * 2 * math.pi),
            )
            for j, q in enumerate(cakram)
        ],
        "batu-tua",
    )


def hijr(s: Susunan) -> None:
    """Dinding setengah lingkaran dari jari-jari, tebal, kedalaman, dan lebar kedua celah."""
    sudut = {k: np.array(v) for k, v in DENAH["kaaba"]["sudut"].items()}
    iraqi, syami = sudut["iraqi"], sudut["syami"]
    e = (syami - iraqi) / np.linalg.norm(syami - iraqi)
    luar = np.array([e[1], -e[0]])
    r, tebal, tinggi = (
        ukuran("hijr.jari_jari_dalam"),
        ukuran("hijr.dinding_tebal"),
        ukuran("hijr.dinding_tinggi"),
    )
    pusat = (iraqi + syami) / 2 + luar * (ukuran("hijr.kedalaman_dalam") - r)
    ke_dinding = ukuran("hijr.kedalaman_dalam") - r
    luar_r = r + tebal
    # Celah diukur dari sudut dinding yang paling dekat ke Ka'bah, yaitu di sisi luarnya.
    ujung = [
        math.asin(max(-1.0, min(1.0, (celah - ke_dinding) / luar_r)))
        for celah in (ukuran("hijr.celah_timur"), ukuran("hijr.celah_barat"))
    ]
    n = 48
    lengkung = 0.12
    penampang = [
        (r, 0),
        (r, tinggi - lengkung),
        (r + lengkung * 0.4, tinggi - lengkung * 0.3),
        (r + lengkung, tinggi),
        (luar_r - lengkung, tinggi),
        (luar_r - lengkung * 0.4, tinggi - lengkung * 0.3),
        (luar_r, tinggi - lengkung),
        (luar_r, 0),
    ]
    kisi = []
    for jari, z in penampang:
        baris = []
        for i in range(n + 1):
            t = ujung[0] + (math.pi - ujung[1] - ujung[0]) * i / n
            q = pusat - e * jari * math.cos(t) + luar * jari * math.sin(t)
            baris.append((q[0], q[1], z))
        kisi.append(baris)
    s.kulit(kisi, "marmer", halus=True)
    for i, balik in ((0, False), (n, True)):
        t = [kisi[k][i] for k in range(len(penampang))]
        s.poligon(t if balik else t[::-1], "marmer")
    for i in (1, n // 2, n - 1):
        a, b = np.array(kisi[3][i]), np.array(kisi[4][i])
        l = Susunan()
        lampu_dinding_hijr(l)
        s.gabung(l, tuple((a + b) / 2))


def maqam(s: Susunan) -> None:
    """Rumah kaca berbingkai emas dengan kubah kecil."""
    x, y = DENAH["maqam"]
    tinggi = DENAH["maqam_tinggi"]
    m = Susunan()
    m.putar(
        [(0.95, 0), (0.95, 0.28), (0.82, 0.34), (0.82, 0.5)],
        8,
        "marmer",
        halus=False,
        putaran=math.pi / 8,
    )
    m.putar([(0.82, 0.5), (0.0, 0.5)], 8, "marmer", halus=False, putaran=math.pi / 8)
    m.putar([(0.68, 0.5), (0.7, 0.58), (0.7, 0.72)], 8, "emas", halus=False, putaran=math.pi / 8)
    badan = tinggi - 0.95
    m.putar([(0.6, 0.72), (0.6, badan)], 8, "kaca", halus=False, putaran=math.pi / 8)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        t = Susunan()
        t.putar(
            [(0.035, 0.7), (0.035, badan)],
            6,
            "emas",
            pusat=(0.64 * math.cos(a), 0.64 * math.sin(a)),
        )
        m.gabung(t)
    m.putar(
        [(0.7, badan), (0.76, badan + 0.06), (0.76, badan + 0.2), (0.66, badan + 0.26)],
        8,
        "emas",
        halus=False,
        putaran=math.pi / 8,
    )
    m.putar(
        [
            (0.6, badan + 0.26),
            (0.62, badan + 0.4),
            (0.52, badan + 0.6),
            (0.3, badan + 0.76),
            (0.0, badan + 0.84),
        ],
        16,
        "emas",
    )
    pucuk(m, badan + 0.82, 0.24, sabit=True)
    # Batu di dalam, sederhana.
    m.kotak(-0.2, -0.2, 0.5, 0.2, 0.2, 0.86, "perak")
    s.gabung(m, (x, y, 0), putar_z=math.radians(-DENAH["kaaba"]["arah_pintu_derajat"]))


def bangun() -> dict:
    bersihkan()
    s = Susunan()
    kaaba(s)
    s.objek("kaaba")
    s = Susunan()
    hijr(s)
    maqam(s)
    s.objek("hijr-maqam")
    return ekspor("kaaba")
