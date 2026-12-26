"""Masjidil Haram: lantai Mataf, riwaq, gedung di sekelilingnya, Mas'a, dan perluasan (PRD-25, 26).

Garis denah dan tinggi bagian berasal dari OpenStreetMap (tingkat B). Bentuk lengkungan, jumlah
kolom, dan hiasan adalah rekonstruksi tingkat C.
"""

import math

from kit import unsur
from kit.mesh import Susunan
from landmarks.dasar import (
    DENAH,
    Instans,
    bersihkan,
    di_dalam,
    dinding,
    ekspor,
    mundur,
    pelat,
    sepanjang,
)

ATAP_RIWAQ = 6.9
PUNCAK_RIWAQ = 9.5
"""Tinggi cincin riwaq di OSM, sampai ujung kubahnya."""
ATAP_MATAF = 21.0
ATAP_MASAA = 30.0
ATAP_PERLUASAN = 35.5


def tengah(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def jarak(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def modul_riwaq(lebar=4.6, hias=True, ruas=6) -> Susunan:
    s = Susunan()
    unsur.dinding_lengkung(
        s, lebar=lebar, tinggi=ATAP_RIWAQ - 3.6, bukaan=lebar - 0.62, pangkal=0.35, runcing=0.62,
        tebal=0.46, ruas=ruas, bahan="batu-krem",
        bahan_busur=("batu-tua", "plester") if hias else None, lebar_busur=0.36,
    )  # fmt: skip
    return s


def riwaq() -> dict:
    """Serambi bergaya Utsmani: kisi kolom, lengkungan dua arah, dan kubah kecil di tiap petak."""
    bersihkan()
    dalam, luar = DENAH["riwaq"]["dalam"], DENAH["riwaq"]["luar"]
    lajur = 4
    kolom, lengkung, lengkung_polos = Susunan(), modul_riwaq(), modul_riwaq(hias=False, ruas=4)
    unsur.kolom(kolom, 3.6, 0.23, 10)
    kolom_dalam = Susunan()
    unsur.kolom(kolom_dalam, 3.6, 0.23, 7, ringkas=True)
    kubah = Susunan()
    unsur.kubah(
        kubah, 1.0, 0.92, tambur=0.28, sisi=12, ruas=4, lancip=0.35, mustaka=0.42, sabit=False
    )
    merlon = Susunan()
    unsur.merlon(merlon, 0.78, 0.95, 0.2, "batu-krem")
    ik, il = Instans("riwaq-kolom", kolom), Instans("riwaq-lengkung", lengkung)
    ikd = Instans("riwaq-kolom-dalam", kolom_dalam)
    ip, ib, im = (
        Instans("riwaq-lengkung-dalam", lengkung_polos),
        Instans("riwaq-kubah", kubah),
        Instans("riwaq-merlon", merlon),
    )
    s = Susunan()
    for r in range(len(dalam) - 1):
        a, b, c, d = dalam[r], dalam[r + 1], luar[r + 1], luar[r]
        n = max(1, round((jarak(a, b) + jarak(d, c)) / 2 / 4.8))
        kisi = [
            [tengah(tengah(a, b, i / n), tengah(d, c, i / n), j / lajur) for i in range(n + 1)]
            for j in range(lajur + 1)
        ]
        akhir = r == len(dalam) - 2
        for j in range(lajur + 1):
            for i in range(n + 1 if akhir else n):
                (ik if j <= 1 else ikd).taruh(*kisi[j][i], 0)
        for j in range(lajur + 1):
            for i in range(n):
                p, q = kisi[j][i], kisi[j][i + 1]
                w = jarak(p, q)
                arah = math.atan2(q[1] - p[1], q[0] - p[0])
                # Muka depan modul harus menghadap Mataf di lajur pertama.
                t = tengah(p, q, 0.5)
                hadap = (
                    arah if (-t[0] * math.sin(arah) + t[1] * math.cos(arah)) > 0 else arah + math.pi
                )
                (il if j == 0 else ip).taruh(*t, 3.6, hadap, (w / 4.6, 1, 1))
        for j in range(lajur):
            for i in range(n + 1 if akhir else n):
                p, q = kisi[j][i], kisi[j + 1][i]
                ip.taruh(
                    *tengah(p, q, 0.5),
                    3.6,
                    math.atan2(q[1] - p[1], q[0] - p[0]),
                    (jarak(p, q) / 4.6, 1, 1),
                )
            for i in range(n):
                sudut = [kisi[j][i], kisi[j][i + 1], kisi[j + 1][i + 1], kisi[j + 1][i]]
                c0 = (sum(x for x, _ in sudut) / 4, sum(y for _, y in sudut) / 4)
                lebar = min(jarak(sudut[0], sudut[1]), jarak(sudut[1], sudut[2])) * 0.40
                ib.taruh(
                    *c0,
                    ATAP_RIWAQ + 0.12,
                    0,
                    (lebar, lebar, min(lebar, (PUNCAK_RIWAQ - ATAP_RIWAQ) / 1.62)),
                )
        # Atap dan langit-langit satu ruas.
        ruas = [a, b, c, d]
        putar = sum(
            ruas[k][0] * ruas[(k + 1) % 4][1] - ruas[(k + 1) % 4][0] * ruas[k][1] for k in range(4)
        )
        ruas = ruas if putar > 0 else ruas[::-1]
        s.poligon([(*p, ATAP_RIWAQ + 0.12) for p in ruas], "plester")
        s.poligon([(*p, ATAP_RIWAQ) for p in reversed(ruas)], "plester")
    # Bibir atap dan merlon di sisi Mataf dan kedua ujung.
    tepi = [luar[0], *dalam, luar[-1]]
    x, y = tepi[1]
    if (tepi[2][0] - x) * (-y) - (tepi[2][1] - y) * (-x) < 0:
        tepi = tepi[::-1]
    # Kanan arah jalan harus menghadap Ka'bah.
    if (tepi[2][1] - tepi[1][1]) * (-tepi[1][0]) - (tepi[2][0] - tepi[1][0]) * (-tepi[1][1]) < 0:
        tepi = tepi[::-1]
    dinding(s, tepi, ATAP_RIWAQ - 0.02, ATAP_RIWAQ + 0.55, "batu-krem", tutup=False)
    for px, py, arah, w in sepanjang(tepi, 0.92, tutup=False):
        im.taruh(px, py, ATAP_RIWAQ + 0.5, arah, (w / 0.92, 1, 1))
    s.objek("riwaq-atap")
    for i in (ik, ikd, il, ip, ib, im):
        i.wujudkan()
    return ekspor("riwaq")


def modul_fasad(
    lebar: float, tinggi: float, *, bukaan: float, pangkal: float, isi="perunggu", runcing=0.7
) -> Susunan:
    """Modul dinding luar: lengkungan dalam, kerawang di belakangnya, dan pelipit."""
    s = Susunan()
    t = 0.7
    unsur.dinding_lengkung(
        s, lebar=lebar, tinggi=tinggi, bukaan=bukaan, pangkal=pangkal, runcing=runcing, tebal=t,
        ruas=6, bahan="marmer-abu", belakang=False,
    )  # fmt: skip
    # Bingkai tipis di sekeliling bukaan.
    for x0, x1 in ((-lebar / 2, -lebar / 2 + 0.28), (lebar / 2 - 0.28, lebar / 2)):
        s.kotak(x0, -t / 2 - 0.12, 0, x1, -t / 2, tinggi, "marmer", bawah=False, atas=False)
    unsur.lis(s, lebar, tinggi - 0.55, 0.55, 0.22, t, "marmer")
    garis = unsur.garis_lengkung(bukaan, pangkal, runcing, 6)
    s.poligon([(x, t / 2 - 0.05, z) for x, z in garis], isi)
    return s


def pasang_fasad(garis, lantai, *, tutup=True, nama="fasad", lebar=6.4, buka=()) -> list[Instans]:
    """`lantai` berisi (z0, tinggi, bukaan, pangkal, isi). `buka` titik gerbang yang dibiarkan terbuka."""
    hasil = []
    for k, (z0, tinggi, bukaan, pangkal, isi) in enumerate(lantai):
        ada = Instans(
            f"{nama}-{k}", modul_fasad(lebar, tinggi, bukaan=bukaan, pangkal=pangkal, isi=isi)
        )
        for x, y, arah, w in sepanjang(garis, lebar, tutup=tutup):
            if k == 0 and any(math.hypot(x - gx, y - gy) < r for gx, gy, r in buka):
                continue
            ada.taruh(x, y, z0, arah, (w / lebar, 1, 1))
        hasil.append(ada)
    return hasil


def dinding_belakang(s: Susunan, garis, z0: float, z1: float, *, buka=()) -> None:
    """Dinding polos tepat di belakang modul fasad, menutup celah di sudut-sudut denah."""
    dalam = mundur(garis, 0.62)
    n = len(dalam)
    for i in range(n):
        a, b = dalam[i], dalam[(i + 1) % n]
        potong = max(1, int(jarak(a, b) / 3))
        for k in range(potong):
            p, q = tengah(a, b, k / potong), tengah(a, b, (k + 1) / potong)
            t = tengah(p, q, 0.5)
            if any(math.hypot(t[0] - gx, t[1] - gy) < r for gx, gy, r in buka):
                continue
            s.poligon([(*p, z0), (*q, z0), (*q, z1), (*p, z1)], "marmer-abu")


def pagar_atap(garis, z: float, *, lebar=1.5, tinggi=1.35, tutup=True, nama="pagar") -> Instans:
    m = Susunan()
    unsur.merlon(m, lebar * 0.86, tinggi, 0.28, "marmer")
    i = Instans(nama, m)
    for x, y, arah, w in sepanjang(garis, lebar, tutup=tutup, minimal=0.3):
        i.taruh(x, y, z, arah, (w / lebar, 1, 1))
    return i


def gerbang_besar(
    s: Susunan, x: float, y: float, arah: float, lebar: float, tinggi: float, dalam: float
) -> None:
    """Portal menonjol berlengkung tiga, dengan bukaan tengah yang bisa dilewati."""
    g = Susunan()
    tepi = lebar * 0.24
    for geser, w, h in (
        (-(lebar - tepi) / 2, tepi, 0.8),
        (0, lebar - 2 * tepi, 1.0),
        ((lebar - tepi) / 2, tepi, 0.8),
    ):
        m = Susunan()
        t = tinggi * h
        unsur.dinding_lengkung(
            m, lebar=w, tinggi=t, bukaan=w * 0.72, pangkal=t * 0.45, runcing=0.7, tebal=dalam,
            ruas=8, bahan="marmer-abu",
        )  # fmt: skip
        unsur.lis(m, w, t - 0.9, 0.9, 0.35, dalam, "marmer")
        g.gabung(m, (geser, 0, 0))
        d = dalam / 2
        g.poligon(
            [
                (geser - w / 2, -d, t),
                (geser + w / 2, -d, t),
                (geser + w / 2, d, t),
                (geser - w / 2, d, t),
            ],
            "marmer",
        )
        for x0, naik in ((geser - w / 2, True), (geser + w / 2, False)):
            q = [(x0, d, 0), (x0, -d, 0), (x0, -d, t), (x0, d, t)]
            g.poligon(q if naik else q[::-1], "marmer-abu")
    s.gabung(g, (x, y, 0), putar_z=arah)


def kubah_bagian(b: dict, skala_mustaka: float) -> tuple:
    xs, ys = [p[0] for p in b["luar"]], [p[1] for p in b["luar"]]
    return (sum(xs) / len(xs), sum(ys) / len(ys), math.sqrt(b["luas"] / math.pi), skala_mustaka)


def gedung_mataf() -> dict:
    """Gedung 21 m di sekeliling Mataf, termasuk perluasan Raja Fahd di barat daya."""
    bersihkan()
    m = DENAH["mataf"]
    lubang = m["dalam"][0]
    s = Susunan()
    pelat(s, m, ATAP_MATAF, "lantai")
    # Aula 22 m di lantai dasar: langit-langit, kolom, dan dinding belakang.
    aula = DENAH["aula"]
    langit = {"luar": aula["luar"], "dalam": [*aula["dalam"], lubang]}
    pelat(s, langit, 8.9, "plester", turun=True)
    gerbang = [(*g["titik"], 9) for g in DENAH["gerbang"] if "Abdul Aziz" in g["nama"]]
    lorong = DENAH["lorong"]["luar"]

    kolom = Susunan()
    unsur.kolom(kolom, 8.9, 0.42, 9, ringkas=True)
    ik = Instans("aula-kolom", kolom)
    lampu = Susunan()
    unsur.lampu_gantung(lampu, 1.1)
    ig = Instans("aula-lampu", lampu)
    # Cincin lubang searah jarum jam, jadi `mundur` menggesernya ke luar Mataf.
    for lapis, d in enumerate((2.2, 9.4, 16.6)):
        garis = mundur(lubang, d)
        for x, y, _, _ in sepanjang(garis, 7.2, minimal=0.5):
            di_lorong = di_dalam((x, y), lorong)
            if di_dalam((x, y), aula["luar"]) and not di_lorong:
                ik.taruh(x, y, 0)
            if lapis == 1:
                ig.taruh(x, y, 8.9)

    # Dinding belakang aula, kecuali tempat lorong menembus fasad luar.
    belakang = Instans("aula-dinding", modul_fasad(7.2, 8.9, bukaan=4.6, pangkal=3.6))
    luar = m["luar"]
    for x, y, arah, w in sepanjang(aula["luar"][::-1], 7.2, minimal=0.2):
        dekat_luar = min(math.hypot(x - g[0], y - g[1]) for g in gerbang) < 11
        if dekat_luar or not di_dalam((x, y), luar):
            continue
        belakang.taruh(x, y, 0, arah, (w / 7.2, 1, 1))

    # Muka yang menghadap Mataf: lantai dasar terbuka, dua lantai di atasnya berkerawang rendah.
    ke_mataf = lubang if _luas(lubang) < 0 else lubang[::-1]
    terbuka = Susunan()
    unsur.dinding_lengkung(
        terbuka,
        lebar=6.6,
        tinggi=9.6,
        bukaan=5.2,
        pangkal=4.6,
        runcing=0.68,
        tebal=0.9,
        ruas=7,
        bahan="marmer-abu",
    )
    unsur.lis(terbuka, 6.6, 8.9, 0.7, 0.28, 0.9, "marmer")
    i0 = Instans("mataf-lantai-0", terbuka)
    atas = Susunan()
    unsur.dinding_lengkung(
        atas,
        lebar=6.6,
        tinggi=5.7,
        bukaan=5.0,
        pangkal=2.2,
        runcing=0.62,
        tebal=0.8,
        ruas=6,
        bahan="marmer-abu",
        belakang=False,
    )
    unsur.lis(atas, 6.6, 5.2, 0.5, 0.24, 0.8, "marmer")
    atas.kotak(-2.5, -0.12, 0, 2.5, 0.02, 1.15, "marmer", bawah=False)
    atas.poligon([(-3.35, 3.2, 0), (3.35, 3.2, 0), (3.35, 3.2, 5.7), (-3.35, 3.2, 5.7)], "gelap")
    for x, naik in ((-3.3, True), (3.3, False)):
        q = [(x, 0.3, 0), (x, 3.25, 0), (x, 3.25, 5.7), (x, 0.3, 5.7)]
        atas.poligon(q if not naik else q[::-1], "gelap")
    atas.poligon([(-3.3, 0.4, 5.6), (-3.3, 3.2, 5.6), (3.3, 3.2, 5.6), (3.3, 0.4, 5.6)], "plester")
    atas.poligon(
        [(-3.3, 0.4, 0.02), (3.3, 0.4, 0.02), (3.3, 3.2, 0.02), (-3.3, 3.2, 0.02)], "marmer"
    )
    i1 = Instans("mataf-lantai-atas", atas)
    for x, y, arah, w in sepanjang(ke_mataf, 6.6):
        i0.taruh(x, y, 0, arah, (w / 6.6, 1, 1))
        for z in (9.6, 15.3):
            i1.taruh(x, y, z, arah, (w / 6.6, 1, 1))

    fasad = pasang_fasad(
        luar,
        [(0, 11.2, 4.4, 4.6, "perunggu"), (11.2, 9.8, 4.2, 4.6, "perunggu")],
        nama="luar-mataf",
        lebar=6.8,
        buka=gerbang,
    )
    for g in DENAH["gerbang"]:
        x, y = g["titik"]
        if any(k in g["nama"] for k in ("Abdul Aziz", "Fahd", "Umra", "Fateh")):
            arah = _arah_tepi(luar, (x, y))
            gerbang_besar(s, x, y, arah, 30, 25.5, 4.4)
    dinding_belakang(s, luar, 0, 11.2, buka=gerbang)
    dinding_belakang(s, luar, 11.2, ATAP_MATAF)
    dinding(s, mundur(ke_mataf, 3.4), 9.6, ATAP_MATAF, "gelap")
    pagar = [
        pagar_atap(luar, ATAP_MATAF, nama="pagar-luar"),
        pagar_atap(ke_mataf, ATAP_MATAF, nama="pagar-dalam", lebar=1.2, tinggi=1.15),
    ]
    for b in DENAH["bagian_haram"]:
        if b["atap"] == "dome" and b["bawah"] == 21:
            x, y, r, mus = kubah_bagian(b, 2.6)
            k = Susunan()
            unsur.kubah(
                k,
                r,
                b["atas"] - 21 - 4.5,
                tambur=4.5,
                sisi=28,
                ruas=10,
                lancip=0.45,
                bahan="plester",
                mustaka=mus,
            )
            s.gabung(k, (x, y, ATAP_MATAF))
    s.objek("gedung-mataf")
    for i in (ik, ig, belakang, i0, i1, *fasad, *pagar):
        i.wujudkan()
    return ekspor("gedung-mataf")


def _luas(g) -> float:
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(g, g[1:] + g[:1], strict=True)) / 2


def _arah_tepi(garis, p) -> float:
    """Arah ruas poligon yang paling dekat dengan titik."""
    terbaik = (math.inf, 0.0)
    for (ax, ay), (bx, by) in zip(garis, garis[1:] + garis[:1], strict=True):
        dx, dy = bx - ax, by - ay
        n = dx * dx + dy * dy
        # Ruas pendek hanya lekuk hiasan di denah, bukan arah fasad.
        if n < 36:
            continue
        t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / n))
        d = math.hypot(ax + t * dx - p[0], ay + t * dy - p[1])
        terbaik = min(terbaik, (d, math.atan2(dy, dx)))
    return terbaik[1]


def masaa() -> dict:
    """Mas'a: empat lantai lintasan sai di antara Safa dan Marwah."""
    bersihkan()
    luar = DENAH["masaa"]["luar"]
    s = Susunan()
    pelat(s, DENAH["masaa"], ATAP_MASAA, "lantai")
    fasad = pasang_fasad(
        luar,
        [
            (0, 9.6, 4.2, 4.2, "perunggu"),
            (9.6, 7, 4.0, 3.0, "perunggu"),
            (16.6, 6.8, 4.0, 2.9, "perunggu"),
            (23.4, 6.6, 4.0, 2.8, "perunggu"),
        ],
        nama="masaa",
        lebar=6.6,
    )
    dinding_belakang(s, luar, 0, ATAP_MASAA)
    pagar = pagar_atap(luar, ATAP_MASAA, nama="pagar-masaa")
    for b in DENAH["bagian_haram"]:
        if b["bawah"] in (30, 34) and b["atap"] in ("dome", "pyramidal") and b["luas"] > 500:
            x, y, r, _ = kubah_bagian(b, 0)
            k = Susunan()
            unsur.kubah(
                k,
                r * 0.82,
                b["atas"] - b["bawah"],
                tambur=max(b["bawah"] - ATAP_MASAA, 1.6),
                sisi=32,
                ruas=10,
                lancip=0.35,
                mustaka=2.4,
            )
            s.gabung(k, (x, y, ATAP_MASAA))
    s.objek("masaa")
    for i in (*fasad, pagar):
        i.wujudkan()
    return ekspor("masaa")


def perluasan() -> dict:
    """Perluasan ketiga: blok 35,5 m dengan bibir 42 m, kubah geser, dan jendela atap."""
    bersihkan()
    p = DENAH["perluasan"]
    s = Susunan()
    pelat(s, p, ATAP_PERLUASAN, "lantai")
    fasad = pasang_fasad(
        p["luar"],
        [(0, 24.5, 6.6, 13.5, "perunggu"), (24.5, 11, 6.2, 4.6, "perunggu")],
        nama="perluasan",
        lebar=9.6,
    )
    dinding_belakang(s, p["luar"], 0, ATAP_PERLUASAN)
    pagar = [pagar_atap(p["luar"], ATAP_PERLUASAN, nama="pagar-perluasan", lebar=2.1, tinggi=2.0)]
    for b in DENAH["bagian_haram"]:
        if b["id"] == "way/967545704":
            # Bibir atap bertingkat di belakang fasad.
            dinding(s, b["luar"], ATAP_PERLUASAN, b["atas"], "marmer-abu")
            pelat(s, b, b["atas"], "lantai")
            pagar.append(
                pagar_atap(b["luar"], b["atas"], nama="pagar-bibir", lebar=2.1, tinggi=1.7)
            )
        elif b["atap"] == "mansard":
            dinding(s, b["luar"], b["bawah"] - 0.5, b["atas"] - 1, "marmer")
            atas = mundur(b["luar"], 1.6)
            n = len(atas)
            for i in range(n):
                j = (i + 1) % n
                s.poligon(
                    [
                        (*b["luar"][i], b["atas"] - 1),
                        (*b["luar"][j], b["atas"] - 1),
                        (*atas[j], b["atas"]),
                        (*atas[i], b["atas"]),
                    ],
                    "kaca",
                )
            s.poligon([(*q, b["atas"]) for q in atas], "kaca")
        elif b["bawah"] in (42, 46) and b["atap"] == "pyramidal":
            x, y, r, _ = kubah_bagian(b, 0)
            besar = b["luas"] > 300
            k = Susunan()
            unsur.kubah(
                k,
                r * 0.9,
                r * (0.86 if besar else 0.8),
                tambur=b["atas"] - b["bawah"] - b["tinggi_atap"] + 0.6,
                sisi=36 if besar else 24,
                ruas=11 if besar else 8,
                lancip=0.4,
                mustaka=4.2 if besar else 2.2,
            )
            s.gabung(k, (x, y, b["bawah"] - 0.2))
    for g in DENAH["gerbang"]:
        if "King Abdullah" in g["nama"]:
            x, y = g["titik"]
            gerbang_besar(s, x, y, _arah_tepi(p["luar"], (x, y)), 52, 44, 7)
    s.objek("perluasan")
    for i in (*fasad, *pagar):
        i.wujudkan()
    return ekspor("perluasan")


def lantai() -> dict:
    """Lantai Mataf, aula, dan pelataran. Pola ubin dihitung shader dari koordinat dunia."""
    bersihkan()
    s = Susunan()
    lubang = DENAH["mataf"]["dalam"][0]
    pelat(
        s, {"luar": lubang if _luas(lubang) > 0 else lubang[::-1], "dalam": []}, 0.0, "lantai-mataf"
    )
    pelat(s, {"luar": DENAH["aula"]["luar"], "dalam": [lubang]}, 0.0, "lantai")
    for r in DENAH["pelataran"]:
        pelat(s, r, -0.01, "lantai")
        dinding(s, r["luar"], -3.0, -0.01, "marmer-abu")
    s.objek("lantai")
    return ekspor("lantai")


def bangun() -> list[dict]:
    return [lantai(), riwaq(), gedung_mataf(), masaa(), perluasan()]
