"""Landmark manasik di luar Haram: Jamarat, Namirah, Masy'aril Haram, Jabal ar-Rahmah, dan rel.

Denahnya dari landmarks/denah_masyair.py, ukurannya dari data/ukuran.json. Yang tidak bersumber,
seperti tinggi dinding masjid dan susunan ramp, bertingkat C.
"""

import itertools
import json
import math

from kit import unsur
from kit.mesh import Susunan
from landmarks import haram, menara
from landmarks.dasar import (
    PIPA,
    Instans,
    bersihkan,
    di_dalam,
    dinding,
    ekspor,
    mundur,
    pelat,
)
from ukuran import ukuran

D = json.loads((PIPA / "out" / "denah-masyair.json").read_text(encoding="utf-8"))


def pagar(s: Susunan, garis, z0: float, z1: float, bahan="beton", tebal=0.32) -> None:
    """Tembok rendah di kedua sisi garis terbuka."""
    for (ax, ay), (bx, by) in itertools.pairwise(garis):
        p = math.hypot(bx - ax, by - ay)
        if p < 1e-3:
            continue
        nx, ny = -(by - ay) / p * tebal, (bx - ax) / p * tebal
        s.poligon([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], bahan)
        s.poligon(
            [(bx + nx, by + ny, z0), (ax + nx, ay + ny, z0), (ax + nx, ay + ny, z1), (bx + nx, by + ny, z1)],
            bahan,
        )  # fmt: skip
        s.poligon(
            [(ax, ay, z1), (bx, by, z1), (bx + nx, by + ny, z1), (ax + nx, ay + ny, z1)], bahan
        )


def hadap(s: Susunan, titik, arah, bahan: str) -> None:
    """Menambah segi empat yang normalnya dipastikan searah `arah`."""
    a, b, c = titik[0], titik[1], titik[2]
    u, v = [b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]
    n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    maju = sum(p * q for p, q in zip(n, arah, strict=True)) > 0
    s.poligon(titik if maju else titik[::-1], bahan)


TEBAL_DEK_M = 1.7
PAGAR_M = 1.2


def ramp(s: Susunan, r: dict, tiang: Instans) -> None:
    k, n = r["kiri"], r["kanan"]
    for i in range(len(k) - 1):
        a, b, c, d = k[i], n[i], n[i + 1], k[i + 1]
        hadap(s, [tuple(p) for p in (a, b, c, d)], (0, 0, 1), "lantai-beton")
        bawah = [(x, y, z - TEBAL_DEK_M) for x, y, z in (a, b, c, d)]
        hadap(s, bawah, (0, 0, -1), "beton")
        for p, q, lain in ((a, d, b), (b, c, a)):
            keluar = (p[0] - lain[0], p[1] - lain[1], 0)
            l = math.hypot(*keluar[:2]) or 1
            tx, ty = -keluar[0] / l * 0.32, -keluar[1] / l * 0.32
            atas = [(p[0], p[1], p[2] + PAGAR_M), (q[0], q[1], q[2] + PAGAR_M)]
            hadap(
                s,
                [
                    (p[0], p[1], p[2] - TEBAL_DEK_M),
                    (q[0], q[1], q[2] - TEBAL_DEK_M),
                    atas[1],
                    atas[0],
                ],
                keluar,
                "beton",
            )
            dalam = [(x + tx, y + ty, z) for x, y, z in atas]
            hadap(
                s,
                [(p[0] + tx, p[1] + ty, p[2]), (q[0] + tx, q[1] + ty, q[2]), dalam[1], dalam[0]],
                (tx, ty, 0),
                "beton",
            )
            hadap(s, [atas[0], atas[1], dalam[1], dalam[0]], (0, 0, 1), "beton")
        if i % 3 == 1 and a[2] - r["tanah"][i] > 4.5:
            for t in (0.22, 0.78):
                x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                tiang.taruh(
                    x, y, r["tanah"][i] - 1, 0, (1, 1, a[2] - TEBAL_DEK_M - r["tanah"][i] + 1.2)
                )


def kanopi(s: Susunan, bentuk: dict, z: float, naik: float) -> None:
    """Membran tarik di atas dek teratas: tepi berombak, ditarik ke satu cincin di tengah."""
    g = bentuk["luar"]
    cx, cy = sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)
    n = 64
    ruas = [math.dist(g[i], g[(i + 1) % len(g)]) for i in range(len(g))]
    keliling = sum(ruas)
    tepi = []
    i, lewat = 0, 0.0
    for k in range(n):
        t = keliling * k / n
        while lewat + ruas[i] < t:
            lewat += ruas[i]
            i += 1
        a, b, f = g[i], g[(i + 1) % len(g)], (t - lewat) / ruas[i]
        tepi.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    baris = []
    for j in range(9):
        q = j / 8 * 0.94
        cincin = []
        for k, (x, y) in enumerate(tepi):
            ombak = abs(math.sin(math.pi * k / 8))
            tarik = 1 - q - 0.07 * ombak * (1 - q)
            h = z + 2.6 * (1 - ombak) * (1 - q) ** 2 + naik * q**1.7
            cincin.append((cx + (x - cx) * tarik, cy + (y - cy) * tarik, h))
        baris.append(cincin)
    s.kulit(baris, "kain", tutup_u=True, halus=True)
    s.kulit([r[::-1] for r in baris], "kain", tutup_u=True, halus=True)
    r0 = max(math.dist(p[:2], (cx, cy)) for p in baris[-1])
    s.putar(
        [(r0, z + naik * 0.86), (r0 * 1.05, z + naik), (0.4, z + naik + 1.6)],
        16,
        "beton",
        pusat=(cx, cy),
    )
    s.putar([(0.55, z - 9), (0.45, z + naik)], 10, "beton", pusat=(cx, cy))
    for k in range(0, n, 8):
        x, y = tepi[k]
        s.putar([(0.42, z - 9), (0.3, z + 2.8)], 8, "beton", pusat=(x, y))


def jamarat() -> dict:
    bersihkan()
    j = D["jamarat"]
    s = Susunan()
    y0, naik = j["y0"], ukuran("jamarat.tinggi_lantai")
    for b in j["dasar"]:
        pelat(s, b, y0, "lantai-beton")
        dinding(s, b["luar"], y0 - 1.6, y0, "beton")
    pilar = Susunan()
    pilar.putar(
        [(1.15, 0), (1.15, naik - 4.2), (1.35, naik - 3.6), (3.1, naik - TEBAL_DEK_M)], 12, "beton"
    )
    kolom = Instans("kolom", pilar)
    lampu = Susunan()
    lampu.kotak(-1.3, -0.16, -0.14, 1.3, 0.16, 0, "lampu", atas=False)
    langit = Instans("lampu", lampu)
    for d in j["dek"]:
        z = y0 + naik * d["lantai"]
        for b in d["bentuk"]:
            pelat(s, b, z, "lantai-beton")
            pelat(s, b, z - TEBAL_DEK_M, "beton", turun=True)
            for c in (b["luar"], *b["dalam"]):
                dinding(s, c, z - TEBAL_DEK_M, z, "beton")
        for g in d["pagar"]:
            pagar(s, g, z, z + PAGAR_M)
        for x, y in j["kolom"]:
            kolom.taruh(x, y, z - naik)
        for x, y in j["lampu"]:
            langit.taruh(x, y, z - TEBAL_DEK_M)
    puncak = y0 + naik * (ukuran("jamarat.lantai") - 1)
    tiang_ramp = Susunan()
    tiang_ramp.putar([(0.95, 0), (0.95, 1)], 10, "beton")
    tiang = Instans("tiang", tiang_ramp)
    for r in j["ramp"]:
        ramp(s, r, tiang)
    for x, y, tanah in j["tiang_lintang"]:
        atas = max(
            (y0 + naik * d["lantai"] for d in j["dek"] if d["lantai"] in (2, 3)
             and any(di_dalam((x, y), b["luar"]) for b in d["bentuk"])),
            default=None,
        )  # fmt: skip
        if atas:
            tiang.taruh(x, y, tanah - 1, 0, (1.4, 1.4, atas - TEBAL_DEK_M - tanah + 1))
    # Dinding jamrah menembus semua lantai dan sedikit melebar ke atas.
    for d in j["dinding"]:
        g = d["garis"]
        g = g if _luas(g) > 0 else g[::-1]
        cx, cy = d["pusat"]
        for z0, z1, k0, k1 in ((y0, puncak + 5, 1, 1.02), (puncak + 5, puncak + 7.5, 1.02, 1.08)):
            baris = [
                [(cx + (x - cx) * k, cy + (y - cy) * k, z) for x, y in g]
                for z, k in ((z0, k0), (z1, k1))
            ]
            s.kulit(baris, "marmer-abu", tutup_u=True)
        pelat(
            s,
            {"luar": [(cx + (x - cx) * 1.08, cy + (y - cy) * 1.08) for x, y in g], "dalam": []},
            puncak + 7.5,
            "marmer",
        )
        bak = penampang(d, 4.2)
        pagar(s, [*bak, bak[0]], y0, y0 + PAGAR_M)
    for b, tanah in zip(j["eskalator"], j["tanah_eskalator"], strict=True):
        atas = puncak + 5
        g = b["luar"]
        dinding(s, g, tanah - 1, tanah + 4, "beton")
        dinding(s, mundur(g, 0.35), tanah + 4, atas - 3, "kaca")
        for z in [tanah + 4 + 6 * i for i in range(int((atas - 7 - tanah) / 6) + 1)]:
            dinding(s, g, z, z + 1.3, "beton")
            pelat(s, {"luar": g, "dalam": []}, z + 1.3, "beton")
            pelat(s, {"luar": g, "dalam": []}, z, "beton", turun=True)
        dinding(s, g, atas - 3, atas, "beton")
        pelat(s, {"luar": g, "dalam": []}, atas, "plester")
    for b in j["kanopi"]:
        kanopi(s, b, puncak + 9, 11)
    s.objek("jamarat")
    for i in (kolom, langit, tiang):
        i.wujudkan()
    return ekspor("jamarat")


def penampang(d: dict, tambah: float):
    """Penampang jamrah yang dilebarkan sama rata, berlawanan jarum jam."""
    a = ukuran("jamarat.dinding_panjang") / 2 + tambah
    b = (
        max(
            abs(
                -math.sin(d["putar"]) * (x - d["pusat"][0])
                + math.cos(d["putar"]) * (y - d["pusat"][1])
            )
            for x, y in d["garis"]
        )
        + tambah
    )
    c, k = math.cos(d["putar"]), math.sin(d["putar"])
    hasil = []
    for i in range(40):
        t = 2 * math.pi * i / 40
        u, v = a * math.cos(t), b * math.sin(t)
        hasil.append((d["pusat"][0] + u * c - v * k, d["pusat"][1] + u * k + v * c))
    return hasil


def _luas(g) -> float:
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(g, [*g[1:], g[0]], strict=True))


def masjid(
    nama: str,
    d: dict,
    *,
    dinding_m: float,
    lebar: float,
    menara_m: float,
    letak_menara,
    kubah,
    gerbang=(),
) -> dict:
    """Masjid besar dari kit: fasad berlengkung, pelipit merlon, kubah, dan menara."""
    bersihkan()
    s = Susunan()
    g, z = d["tapak"]["luar"], d["y0"]
    atas = z + dinding_m
    pelat(s, {"luar": g, "dalam": []}, z, "lantai-beton")
    pelat(s, {"luar": mundur(g, 0.4), "dalam": []}, atas - 0.35, "plester")
    dinding(s, g, z - 1.4, z + 0.02, "marmer-abu")
    dinding(s, mundur(g, 0.7), z, atas, "marmer-abu")
    lantai = [(0.0, dinding_m, lebar * 0.62, dinding_m * 0.42, "perunggu")]
    buka = [(x, y, l * 0.62) for (x, y), _, l in gerbang]
    fasad = haram.pasang_fasad(
        g, [(z + a, b, c, e, f) for a, b, c, e, f in lantai], nama="fasad", lebar=lebar, buka=buka
    )
    tepi = haram.pagar_atap(g, atas, lebar=2.1, tinggi=1.5, nama="merlon")
    for (x, y), arah, l in gerbang:
        p = Susunan()
        haram.gerbang_besar(p, 0, 0, 0, l, dinding_m + 5, 5)
        # Pintu kayu yang tertutup: bagian dalam belum dibuat.
        p.poligon(
            [
                (-l / 2, 1.2, 0),
                (l / 2, 1.2, 0),
                (l / 2, 1.2, dinding_m + 2),
                (-l / 2, 1.2, dinding_m + 2),
            ],
            "perunggu",
        )
        s.gabung(p, (x, y, z), putar_z=arah)
    for x, y, r in kubah:
        k = Susunan()
        unsur.kubah(k, r, r * 0.95, tambur=r * 0.55, sisi=28, ruas=9, lancip=0.35, mustaka=r * 0.32)
        s.gabung(k, (x, y, atas - 0.4))
    s.objek(nama)
    # Menara kit setinggi 68 m di atas alasnya, jadi skalanya mengikuti tinggi yang diminta.
    k = menara_m / 89
    # Menara yang lebih rendah juga lebih ramping, tetapi tidak sebanding penuh supaya tetap kokoh.
    m = Instans("menara", menara.lama(k, 0.16 + 0.7 * k))
    for x, y in letak_menara:
        m.taruh(x, y, z + 21 * k, d["arah"])
    for i in (*fasad, tepi, m):
        i.wujudkan()
    return ekspor(nama)


def namirah() -> dict:
    d = D["namirah"]
    c, k = math.cos(d["arah"]), math.sin(d["arah"])
    # Letak tiga kubah di sumbu masjid tidak bersumber: tingkat C.
    kubah = [
        (d["pusat"][0] + c * t, d["pusat"][1] + k * t, 11.0 if t == 0 else 8.5)
        for t in (-62, 0, 62)
    ]
    assert len(kubah) == ukuran("namirah.kubah")
    assert len(d["menara"]) == ukuran("namirah.menara_jumlah")
    return masjid(
        "namirah", d, dinding_m=13, lebar=7.2, menara_m=ukuran("namirah.menara_tinggi"),
        letak_menara=d["menara"], kubah=kubah,
        gerbang=[(g["titik"], g["arah"], g["lebar"] - 0.6) for g in d["gerbang"]],
    )  # fmt: skip


def masyaril() -> dict:
    d = D["masyaril"]
    c, k = math.cos(d["arah"]), math.sin(d["arah"])
    p, l = ukuran("masyaril_haram.panjang") / 2 - 4, ukuran("masyaril_haram.lebar") / 2
    sudut = [
        (d["pusat"][0] + c * i * p + k * (l - 4), d["pusat"][1] + k * i * p - c * (l - 4))
        for i in (-1, 1)
    ]
    muka = (d["pusat"][0] + k * l, d["pusat"][1] - c * l)
    return masjid(
        "masyaril", d, dinding_m=9, lebar=6.2, menara_m=ukuran("masyaril_haram.menara_tinggi"),
        letak_menara=sudut, kubah=[(*d["pusat"], 5.5)], gerbang=[(muka, d["arah"], 17.0)],
    )  # fmt: skip


def rahmah() -> dict:
    bersihkan()
    d = D["rahmah"]
    s = Susunan()
    baris, kolom = d["ukuran"]
    x = lambda j: d["x0"] + j * d["sel"]
    y = lambda i: d["y0"] - i * d["sel"]
    z, sah = d["kisi"], d["sah"]
    simpul, celah = {}, {}

    def titik(i, j):
        if (i, j) not in simpul:
            simpul[i, j] = s._tambah([(x(j), y(i), z[i][j])])
            celah[simpul[i, j]] = d["celah"][i][j]
        return simpul[i, j]

    for i in range(baris - 1):
        for j in range(kolom - 1):
            if not (sah[i][j] and sah[i + 1][j] and sah[i][j + 1] and sah[i + 1][j + 1]):
                continue
            a, b, c, e = titik(i + 1, j), titik(i + 1, j + 1), titik(i, j + 1), titik(i, j)
            # Diagonal mengikuti lereng yang lebih landai supaya tepi batu tidak bergerigi.
            pecah = (
                ((a, b, c), (a, c, e))
                if abs(z[i + 1][j] - z[i][j + 1]) < abs(z[i + 1][j + 1] - z[i][j])
                else ((a, b, e), (b, c, e))
            )
            for f in pecah:
                s.muka.append(f)
                # u menyimpan seberapa menonjol batunya; celahnya digelapkan mesin.
                s.uv.append([(celah[q], 0) for q in f])
                s.bahan.append("lantai-granit")
                s.halus.append(True)
    px, py, pz = d["puncak"]
    # Halaman puncak dan tugu putih setinggi registri.
    s.putar(
        [(10.5, pz - 2.5), (10.5, pz + 0.12), (0, pz + 0.12)],
        28,
        "lantai-beton",
        pusat=(px, py),
        halus=False,
    )
    s.putar(
        [(10.5, pz + 0.12), (10.5, pz + 1.0), (10.2, pz + 1.0), (10.2, pz + 0.12)],
        28,
        "beton",
        pusat=(px, py),
        halus=False,
    )
    h = ukuran("jabal_rahmah.tugu")
    for a, b0, b1 in ((1.5, 0.12, 0.5), (1.15, 0.5, 0.9), (0.9, 0.9, h)):
        s.kotak(px - a, py - a, pz + b0, px + a, py + a, pz + b1, "plester", bawah=False)
    # Anak tangga selebar 4 m, dengan tembok rendah di kedua sisinya.
    t = d["tangga"]
    lebar = 2.1
    tepi = ([], [])
    for i in range(len(t) - 1):
        (ax, ay, az), (bx, by, bz) = t[i], t[i + 1]
        p = math.hypot(bx - ax, by - ay) or 1
        nx, ny = -(by - ay) / p * lebar, (bx - ax) / p * lebar
        if math.hypot(ax - px, ay - py) < 10.4:
            break
        hadap(
            s,
            [
                (ax + nx, ay + ny, bz),
                (ax - nx, ay - ny, bz),
                (bx - nx, by - ny, bz),
                (bx + nx, by + ny, bz),
            ],
            (0, 0, 1),
            "lantai-beton",
        )
        if bz - az > 0.01:
            hadap(
                s,
                [
                    (ax + nx, ay + ny, az),
                    (ax - nx, ay - ny, az),
                    (ax - nx, ay - ny, bz),
                    (ax + nx, ay + ny, bz),
                ],
                (ax - bx, ay - by, 0),
                "beton",
            )
        for k, m in ((0, 1), (1, -1)):
            tepi[k].append((ax + nx * m, ay + ny * m, bz))
    for k in (0, 1):
        for p, q in zip(tepi[k][::3], tepi[k][3::3], strict=False):
            for dz0, dz1, sisi in ((-2.2, 0.55, 1), (0, 0.55, -1)):
                lain = min(tepi[1 - k], key=lambda v: math.dist(v[:2], p[:2]))
                arah = ((p[0] - lain[0]) * sisi, (p[1] - lain[1]) * sisi, 0)
                g = 0 if sisi > 0 else 0.25 / (2 * lebar)
                a = (p[0] + (lain[0] - p[0]) * g, p[1] + (lain[1] - p[1]) * g)
                b = (q[0] + (lain[0] - p[0]) * g, q[1] + (lain[1] - p[1]) * g)
                hadap(
                    s,
                    [(*a, p[2] + dz0), (*b, q[2] + dz0), (*b, q[2] + dz1), (*a, p[2] + dz1)],
                    arah,
                    "beton",
                )
            lain = min(tepi[1 - k], key=lambda v: math.dist(v[:2], p[:2]))
            f = 0.25 / (2 * lebar)
            gx, gy = (lain[0] - p[0]) * f, (lain[1] - p[1]) * f
            hadap(
                s,
                [
                    (p[0], p[1], p[2] + 0.55),
                    (q[0], q[1], q[2] + 0.55),
                    (q[0] + gx, q[1] + gy, q[2] + 0.55),
                    (p[0] + gx, p[1] + gy, p[2] + 0.55),
                ],
                (0, 0, 1),
                "beton",
            )
    s.objek("rahmah")
    return ekspor("rahmah")


def peron(s: Susunan, g, arah, i: int, sisi: int) -> None:
    """Satu ruas peron 15 m di satu sisi rel, dengan dinding kaca dan atap melengkung."""

    def titik(k: int, u: float, v: float) -> tuple:
        (x, y, z, _), (cx, cy) = g[k], arah[k]
        return (x + cy * u * sisi, y - cx * u * sisi, z + v)

    def bidang(u0, v0, u1, v1) -> list:
        return [titik(i, u0, v0), titik(i, u1, v1), titik(i + 1, u1, v1), titik(i + 1, u0, v0)]

    keluar = (arah[i][1] * sisi, -arah[i][0] * sisi, 0)
    dalam = (-keluar[0], -keluar[1], 0)
    hadap(s, bidang(4.5, 0.95, 11, 0.95), (0, 0, 1), "lantai-beton")
    hadap(s, bidang(4.5, -0.5, 11, -0.5), (0, 0, -1), "beton")
    hadap(s, bidang(11, -0.5, 11, 2.2), keluar, "beton")
    hadap(s, bidang(10.8, 0.95, 10.8, 2.2), dalam, "beton")
    hadap(s, bidang(11, 2.2, 11, 5.4), keluar, "kaca")
    hadap(s, bidang(4.5, -0.5, 4.5, 0.95), dalam, "beton")
    for u0, v0, u1, v1 in ((12, 5.4, 7, 7.2), (7, 7.2, 0, 8.0)):
        hadap(s, bidang(u0, v0, u1, v1), (0, 0, 1), "plester")
        hadap(s, bidang(u0, v0 - 0.3, u1, v1 - 0.3), (0, 0, -1), "plester")
    hadap(s, bidang(12, 5.1, 12, 5.4), keluar, "plester")


def rel() -> dict:
    bersihkan()
    d = D["rel"]
    g = d["garis"]
    s = Susunan()
    tiang_ = Susunan()
    tiang_.putar([(1.05, 0), (1.05, 1)], 10, "beton")
    tiang = Instans("tiang", tiang_)
    kepala = Susunan()
    kepala.poligon(
        [(-4.2, -1.1, 0), (4.2, -1.1, 0), (1.1, -1.1, -2), (-1.1, -1.1, -2)][::-1], "beton"
    )
    kepala.poligon([(-4.2, 1.1, 0), (4.2, 1.1, 0), (1.1, 1.1, -2), (-1.1, 1.1, -2)], "beton")
    for a in (-1, 1):
        kepala.poligon(
            [(a * 4.2, -1.1, 0), (a * 4.2, 1.1, 0), (a * 1.1, 1.1, -2), (a * 1.1, -1.1, -2)][::a],
            "beton",
        )
    kapital = Instans("kepala", kepala)

    n = len(g)
    arah = []
    for i in range(n):
        a, b = g[max(i - 1, 0)], g[min(i + 1, n - 1)]
        p = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        arah.append(((b[0] - a[0]) / p, (b[1] - a[1]) / p))
    # Penampang gelagar: (samping, tinggi terhadap rel, bahan ke titik berikutnya).
    potongan = [
        (-4.4, 0.7),
        (-4.4, -0.5),
        (-2.2, -2.1),
        (2.2, -2.1),
        (4.4, -0.5),
        (4.4, 0.7),
        (4.1, 0.7),
        (4.1, -0.3),
        (-4.1, -0.3),
        (-4.1, 0.7),
    ]
    baris = []
    for (x, y, z, _), (cx, cy) in zip(g, arah, strict=True):
        baris.append([(x + cy * u, y - cx * u, z + v) for u, v in potongan])
    m = len(potongan)
    for i in range(n - 1):
        for k in range(m):
            q = (k + 1) % m
            s.poligon([baris[i][k], baris[i][q], baris[i + 1][q], baris[i + 1][k]][::-1], "beton")
        for u in (-2.7, -1.2, 1.2, 2.7):
            a, b = g[i], g[i + 1]
            (ax, ay), (bx, by) = arah[i], arah[i + 1]
            titik = [
                (a[0] + ay * (u - 0.06), a[1] - ax * (u - 0.06), a[2] - 0.12),
                (a[0] + ay * (u + 0.06), a[1] - ax * (u + 0.06), a[2] - 0.12),
                (b[0] + by * (u + 0.06), b[1] - bx * (u + 0.06), b[2] - 0.12),
                (b[0] + by * (u - 0.06), b[1] - bx * (u - 0.06), b[2] - 0.12),
            ]
            hadap(s, titik, (0, 0, 1), "gelap")
        if i % 2 == 0:
            x, y, z, tanah = g[i]
            if z - 4.1 - tanah > 1:
                tiang.taruh(x, y, tanah - 1, 0, (1, 1, z - 4.0 - tanah + 1))
            kapital.taruh(x, y, z - 2.1, math.atan2(arah[i][1], arah[i][0]) + math.pi / 2)
    setengah = ukuran("kereta.panjang_rangkaian") / 2 / 15
    for st in d["stasiun"]:
        a, b = max(0, round(st["di"] - setengah)), min(n - 1, round(st["di"] + setengah))
        for i in range(a, b):
            for sisi in (-1, 1):
                peron(s, g, arah, i, sisi)
            x, y, z, tanah = g[i]
            for sisi in (-1, 1):
                tiang.taruh(
                    x + arah[i][1] * 8 * sisi,
                    y - arah[i][0] * 8 * sisi,
                    tanah - 1,
                    0,
                    (0.7, 0.7, z - 0.5 - tanah + 1),
                )
    s.objek("rel")
    tiang.wujudkan()
    kapital.wujudkan()
    return ekspor("rel")


def hira() -> dict:
    """Jalur bertangga ke Gua Hira. Guanya sendiri tidak dibuat, karena bentuknya belum bersumber."""
    bersihkan()
    s = Susunan()
    t = D["hira"]["jalur"]
    lebar = 1.4
    for i in range(len(t) - 1):
        (ax, ay, az), (bx, by, bz) = t[i], t[i + 1]
        p = math.hypot(bx - ax, by - ay) or 1
        nx, ny = -(by - ay) / p * lebar, (bx - ax) / p * lebar
        z = max(az, bz)
        hadap(
            s,
            [
                (ax + nx, ay + ny, z),
                (ax - nx, ay - ny, z),
                (bx - nx, by - ny, z),
                (bx + nx, by + ny, z),
            ],
            (0, 0, 1),
            "lantai-beton",
        )
        muka = (ax - bx, ay - by, 0) if bz > az else (bx - ax, by - ay, 0)
        x, y = (ax, ay) if bz > az else (bx, by)
        hadap(
            s,
            [
                (x + nx, y + ny, z - 0.8),
                (x - nx, y - ny, z - 0.8),
                (x - nx, y - ny, z),
                (x + nx, y + ny, z),
            ],
            muka,
            "beton",
        )
        for m in (1, -1):
            sisi = (nx * m, ny * m, 0)
            hadap(
                s,
                [
                    (ax + nx * m, ay + ny * m, z - 1.6),
                    (bx + nx * m, by + ny * m, z - 1.6),
                    (bx + nx * m, by + ny * m, z),
                    (ax + nx * m, ay + ny * m, z),
                ],
                sisi,
                "beton",
            )
    s.objek("hira")
    return ekspor("hira")


def bangun() -> list[dict]:
    return [jamarat(), namirah(), masyaril(), rahmah(), rel(), hira()]
