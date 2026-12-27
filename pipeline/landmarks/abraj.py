"""Abraj Al Bait: tujuh menara, podium, dan menara jam (PRD-30).

Denah dan susunan bagian dari OpenStreetMap; tinggi akhir tiap menara dari data/ukuran.json.
"""

import math

from kit import hias, unsur
from kit.mesh import Susunan
from landmarks.dasar import DENAH, Instans, bersihkan, dinding, ekspor, mundur, pelat, ruas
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


JARAK_PILASTER_M = 7.8


def busana(s: Susunan, garis, z0: float, z1: float, lengkung: Instans) -> None:
    """Pilaster, pita lantai tiap delapan tingkat, dan deretan lengkungan di puncak badan menara.

    Jaraknya kelipatan irama jendela di shader `hotel` (3,9 x 3,55 m), jadi keduanya selaras.
    """
    pangkal = z1 - 14
    for ax, ay, arah, panjang in ruas(garis):
        m = Susunan()
        n = max(1, round(panjang / JARAK_PILASTER_M))
        w = panjang / n
        if panjang < 3:
            continue
        for i in range(n + 1):
            x = i * w
            hias.kotak_depan(m, x - 0.55, x + 0.55, z0, z1 - 3.3, -0.75, 0, "batu-krem")
        for z in [z0 + 28.4 * k for k in range(1, int((pangkal - z0) / 28.4) + 1)]:
            hias.kotak_depan(m, 0, panjang, z - 0.9, z + 0.9, -0.95, 0, "plester")
            hias.kotak_depan(m, 0, panjang, z - 0.18, z + 0.18, -1.02, -0.95, "emas")
        s.gabung(m, (ax, ay, 0), putar_z=arah)
        if panjang < 6:
            continue
        c, d = math.cos(arah), math.sin(arah)
        for i in range(n):
            t = (i + 0.5) * w
            # Sedikit di depan dinding supaya tidak berkedip dengannya.
            lengkung.taruh(
                ax + t * c + d * 0.42,
                ay + t * d - c * 0.42,
                pangkal,
                arah,
                (w / JARAK_PILASTER_M, 1, 1),
            )


def modul_lengkung() -> Susunan:
    """Lengkungan tinggi berkerawang di empat lantai teratas."""
    s = Susunan()
    unsur.dinding_lengkung(s, lebar=JARAK_PILASTER_M, tinggi=10.8, bukaan=5.4, pangkal=5.6, runcing=0.68, tebal=0.7, ruas=6, bahan="batu-krem", belakang=False)  # fmt: skip
    hias.bingkai_lengkung(s, 5.4, 5.6, 0.68, -0.35, lebar=0.35, maju=0.18)
    s.poligon([(x, 0.3, z) for x, z in unsur.garis_lengkung(5.4, 5.6, 0.68, 6)], "perunggu")
    hias.muqarnas(s, JARAK_PILASTER_M, -0.35, 9.7, 1.1, 0.6, sel=0.98)
    for sisi in (-1, 1):
        hias.roset(s, sisi * 2.95, -0.36, 9.0, 0.5, "emas")
    return s


TINGGI_SUDUT_M, TINGGI_MERLON_M = 9.3, 4.2
"""Naiknya menara sudut dan merlon dari alas mahkota. Badan menara dikurangi sebesar ini."""


def sudut(b: dict) -> list:
    """Sudut denah yang cukup tajam dan lapang untuk menara sudut."""
    g, hasil = b["luar"], []
    for i, (x, y) in enumerate(g):
        (px, py), (qx, qy) = g[i - 1], g[(i + 1) % len(g)]
        u, v = math.atan2(y - py, x - px), math.atan2(qy - y, qx - x)
        belok = math.degrees(abs(math.atan2(math.sin(v - u), math.cos(v - u))))
        lapang = min(math.dist((x, y), (px, py)), math.dist((x, y), (qx, qy)))
        if belok >= 50 and lapang >= 6:
            hasil.append((x, y))
    return hasil


def mahkota(s: Susunan, b: dict, z: float) -> None:
    """Bibir menonjol, merlon besar, dan menara sudut berkubah di puncak menara hotel."""
    tepi = mundur(b["luar"], -0.9)
    for ax, ay, arah, panjang in ruas(tepi):
        n = max(1, round(panjang / 2.6))
        m = Susunan()
        for i in range(n):
            e = Susunan()
            unsur.merlon(e, panjang / n * 0.84, 2.6, 0.5, "plester")
            m.gabung(e, ((i + 0.5) * panjang / n, 0.3, z + 1.6))
        s.gabung(m, (ax, ay, 0), putar_z=arah)
    for x, y in sudut(b):
        s.putar([(2.2, z - 12), (2.2, z + 5), (2.6, z + 5.4), (2.6, z + 6.2), (1.9, z + 6.4)], 8, "plester", pusat=(x, y), halus=False)  # fmt: skip
        s.putar(
            [(r, z + 6.4 + h) for r, h in unsur.profil_kubah(1.95, 2.9, 6, 0.8)],
            12,
            "emas",
            pusat=(x, y),
        )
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


def menara_jam(s: Susunan, bagian: list[dict], lengkung: Instans | None = None) -> None:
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
        besar = b["luas"] > 600 and b["atas"] - b["bawah"] > 20
        if lengkung and besar and bahan in ("hotel", "batu-krem", "batu-tua", "plester"):
            busana(s, b["luar"], b["bawah"], b["atas"], lengkung)
    # Bagian-bagian di OSM tidak saling menempel; inti ini menutup celah di antaranya.
    s.putar([(17, 78), (17, 430)], 4, "batu-krem", pusat=JAM, halus=False, putaran=0.5882)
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
    lengkung = Instans("abraj-lengkung", modul_lengkung())
    menara_jam(s, bagian, lengkung)
    for b in bagian:
        c = rata(b["luar"])
        if math.hypot(c[0] - JAM[0], c[1] - JAM[1]) < 30 and b["atas"] > 81:
            continue
        kunci = next((k for k in MENARA if k in b["nama"]), None)
        if kunci:
            # Ujung hiasan tertinggi tepat di tinggi yang tercatat di registri.
            alas = ukuran(MENARA[kunci]) - (TINGGI_SUDUT_M if sudut(b) else TINGGI_MERLON_M)
            blok(s, b, b["bawah"], alas, "hotel")
            busana(s, b["luar"], max(b["bawah"], 60), alas, lengkung)
            mahkota(s, b, alas)
        elif b["bawah"] < 100 and b["atas"] <= 81:
            blok(
                s,
                b,
                0 if b["bawah"] < 1 else b["bawah"],
                b["atas"],
                "hotel" if b["atas"] > 30 else "batu-krem",
            )
            if b["atas"] > 30 and b["luas"] > 900:
                busana(s, b["luar"], max(0, b["bawah"]), b["atas"], lengkung)
        # Cincin di puncak menara Qibla dan Maqam sudah digantikan mahkota.
    s.objek("abraj")
    lengkung.wujudkan()
    return ekspor("abraj")
