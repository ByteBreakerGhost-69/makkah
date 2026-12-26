"""Abraj Al Bait: tujuh menara, podium, dan menara jam (PRD-30).

Denah dan susunan bagian dari OpenStreetMap; tinggi akhir tiap menara dari data/ukuran.json.
"""

import math

from kit import unsur
from kit.mesh import Susunan
from landmarks.dasar import DENAH, bersihkan, dinding, ekspor, mundur, pelat
from ukuran import ukuran

BAHAN = {
    "#3d696b": "kaca",
    "#ffcc00": "emas",
    "white": "plester",
    "#5e454b": "batu-tua",
    "#9e7c62": "batu-krem",
    "#544c37": "batu-tua",
    "#786c57": "batu-tua",
    "#787d79": "batu-krem",
}
MENARA = {
    "ZamZam": "abraj.zamzam",
    "Hajar": "abraj.hajar",
    "Qibla": "abraj.qibla",
    "Maqam": "abraj.maqam",
    "Safa Tower": "abraj.safa",
    "Marwah": "abraj.marwah",
}
JAM = (-66.55, -486.4)
MUKA_JAM = (426.0, 469.0)


def rata(garis):
    return (sum(p[0] for p in garis) / len(garis), sum(p[1] for p in garis) / len(garis))


def blok(s: Susunan, b: dict, bawah: float, atas: float, bahan: str) -> None:
    dinding(s, b["luar"], bawah, atas, bahan)
    for d in b["dalam"]:
        dinding(s, d, bawah, atas, bahan)
    pelat(s, b, atas, "batu-krem" if bahan == "hotel" else bahan)


def mahkota(s: Susunan, b: dict, z: float) -> None:
    """Bibir menonjol dan kubah kecil di puncak menara hotel."""
    luar = mundur(b["luar"], -1.1)
    dinding(s, luar, z - 3.2, z + 1.6, "plester")
    pelat(s, {"luar": luar, "dalam": []}, z + 1.6, "plester")
    pelat(s, {"luar": luar, "dalam": []}, z - 3.2, "plester", turun=True)


def muka_jam(s: Susunan, sudut: float, jarak: float, z: float, sisi: float) -> None:
    """Satu muka jam; bahan `jam` menggambar angka dan jarum di shader."""
    c, d = math.cos(sudut), math.sin(sudut)
    h = sisi / 2

    def t(x, zz, maju=0.0):
        r = jarak + maju
        return (JAM[0] + c * r - d * x, JAM[1] + d * r + c * x, zz)

    s.poligon(
        [t(-h, z - h, 0.5), t(h, z - h, 0.5), t(h, z + h, 0.5), t(-h, z + h, 0.5)],
        "jam",
        [(0, 0), (1, 0), (1, 1), (0, 1)],
    )
    # Bingkai emas berpenampang trapesium.
    w = 1.7
    luar = [(-h - w, z - h - w), (h + w, z - h - w), (h + w, z + h + w), (-h - w, z + h + w)]
    dalam = [(-h, z - h), (h, z - h), (h, z + h), (-h, z + h)]
    for i in range(4):
        a, b, p, q = luar[i], luar[(i + 1) % 4], dalam[(i + 1) % 4], dalam[i]
        s.poligon([t(*a, 0.9), t(*b, 0.9), t(*p, 0.9), t(*q, 0.9)], "emas")
        s.poligon([t(*q, 0.9), t(*p, 0.9), t(*p, 0.4), t(*q, 0.4)], "emas")
        s.poligon([t(*b, 0.9), t(*a, 0.9), t(*a, -0.6), t(*b, -0.6)], "emas")


def menara_jam(s: Susunan, bagian: list[dict]) -> None:
    """Dari badan hotel sampai bulan sabit di 601 m."""
    puncak = ukuran("abraj.jam")
    for b in bagian:
        c = rata(b["luar"])
        if math.hypot(c[0] - JAM[0], c[1] - JAM[1]) > 30 or b["atas"] <= 81 or b["bawah"] >= 426:
            continue
        bahan = (
            "hotel"
            if b["atas"] - b["bawah"] > 10 and b["warna"] == "#aca392"
            else BAHAN.get(b["warna"], "batu-krem")
        )
        blok(s, b, b["bawah"], b["atas"], bahan)
    # Arah muka jam mengikuti ruas terpanjang blok putih di belakangnya.
    putih = next(b for b in bagian if b["bawah"] == 426 and b["atas"] == 469)
    g = putih["luar"]
    a, b_ = max(zip(g, g[1:] + g[:1], strict=True), key=lambda r: math.dist(*r))
    arah = math.atan2(b_[1] - a[1], b_[0] - a[0])
    blok(s, putih, *MUKA_JAM, "plester")
    sisi = ukuran("abraj.muka_jam")
    z = sum(MUKA_JAM) / 2
    for k in range(4):
        n = arah - math.pi / 2 + k * math.pi / 2
        # Jarak dari sumbu ke permukaan blok di arah itu.
        jauh = max((p[0] - JAM[0]) * math.cos(n) + (p[1] - JAM[1]) * math.sin(n) for p in g)
        muka_jam(s, n, jauh + 0.6, z, sisi)
        # Pilar sudut di antara dua muka.
        m = n + math.pi / 4
        r = math.hypot(jauh, jauh) * 0.93
        x, y = JAM[0] + r * math.cos(m), JAM[1] + r * math.sin(m)
        s.putar(
            [(3.4, 420), (3.4, 474), (4.0, 475), (4.0, 478), (2.8, 479)],
            8,
            "plester",
            pusat=(x, y),
            halus=False,
        )
        s.putar(
            [(rr, 479 + h) for rr, h in unsur.profil_kubah(2.8, 5.5, 6, 0.9)],
            12,
            "emas",
            pusat=(x, y),
        )
    # Mahkota di atas jam: dua trap, lentera kaca, lalu pucuk.
    segi = lambda r, z0, z1, bahan, n=8: s.putar(
        [(r, z0), (r, z1), (0, z1)], n, bahan, pusat=JAM, halus=False, putaran=arah + math.pi / n
    )
    segi(27, 469, 474, "plester", 4)
    segi(23.5, 474, 493, "batu-krem", 4)
    segi(24.6, 493, 495, "emas", 4)
    segi(16.5, 495, 500, "plester")
    for r, z0, z1 in ((12.2, 500, 503.5), (13.4, 503.5, 508), (14.4, 508, 512.5)):
        segi(r, z0, z1, "kaca")
    s.putar(
        [(14.8, 512.5), (14.8, 514), (11, 520), (7.4, 528), (7.8, 529), (7.8, 532)],
        16,
        "emas",
        pusat=JAM,
        halus=False,
    )
    # Pucuk mengecil dari 532 m, lalu ruang permata, lalu sabit yang puncaknya tepat 601 m.
    s.putar(
        [
            (6.4, 532),
            (5.2, 540),
            (3.6, 556),
            (2.6, 570),
            (4.6, 573),
            (6.2, 575.5),
            (4.6, 578),
            (1.6, 580),
            (1.2, 584),
        ],
        20,
        "emas",
        pusat=JAM,
    )
    jari = (puncak - 583) / 2.05
    # Ujung sabit berada 52 derajat di atas pusatnya.
    pusat_z = puncak - jari * math.sin(math.radians(52))
    unsur.bulan_sabit(s, (JAM[0], JAM[1], pusat_z), jari, 1.15, 28)


def bangun() -> dict:
    bersihkan()
    s = Susunan()
    bagian = DENAH["bagian_abraj"]
    menara_jam(s, bagian)
    for b in bagian:
        c = rata(b["luar"])
        if math.hypot(c[0] - JAM[0], c[1] - JAM[1]) < 30 and b["atas"] > 81:
            continue
        kunci = next((k for k in MENARA if k in b["nama"]), None)
        if kunci:
            atas = ukuran(MENARA[kunci])
            blok(s, b, b["bawah"], atas - 1.6, "hotel")
            mahkota(s, b, atas - 1.6)
        elif b["bawah"] < 100 and b["atas"] <= 81:
            blok(
                s,
                b,
                0 if b["bawah"] < 1 else b["bawah"],
                b["atas"],
                "hotel" if b["atas"] > 30 else "batu-krem",
            )
        # Cincin di puncak menara Qibla dan Maqam sudah digantikan mahkota.
    # Podium menghadap masjid: deretan lengkungan tinggi.
    s.objek("abraj")
    return ekspor("abraj")
