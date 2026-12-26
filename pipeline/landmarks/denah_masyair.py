"""Denah Jamarat, Namirah, Masy'aril Haram, Jabal ar-Rahmah, jalur Gua Hira, dan Kereta Masyair.

Pakai: python -m landmarks.denah_masyair (setelah terrain). Hasilnya out/denah-masyair.json, di
sumbu Blender: x timur, y utara, z atas.
"""

import functools
import itertools
import json

import numpy as np
import shapely
from scipy.ndimage import gaussian_filter, gaussian_filter1d, minimum_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

from landmarks.denah import cincin
from osm import masyair as M
from osm.bagian import MASYAIR, ke_dunia, poligon, semua
from terrain.fetch import KELUARAN
from ukuran import ukuran

BAWAH_LANTAI_M = 0.3
"""Tanah di bawah bangunan sedikit lebih rendah dari lantainya."""


@functools.cache
def unsur() -> dict:
    return semua(MASYAIR)


@functools.cache
def P(i: int) -> shapely.Geometry:
    u = unsur()[f"way/{i}"]
    return poligon(u) if "luar" in u else shapely.Polygon(ke_dunia(u["garis"]))


def titik(i: int) -> np.ndarray:
    return ke_dunia([unsur()[f"node/{i}"]["titik"]])[0]


def persegi(tapak: shapely.Geometry, panjang: float, lebar: float) -> shapely.Geometry:
    """Persegi berukuran registri, berpusat dan searah dengan tapak OSM."""
    c = shapely.get_coordinates(shapely.minimum_rotated_rectangle(tapak))
    a, b = c[1] - c[0], c[2] - c[1]
    arah = a if np.hypot(*a) >= np.hypot(*b) else b
    arah = arah / np.hypot(*arah)
    tegak = np.array([-arah[1], arah[0]])
    pusat = shapely.get_coordinates(shapely.centroid(tapak))[0]
    p, l = panjang / 2, lebar / 2
    return shapely.Polygon(
        [pusat + arah * i * p + tegak * j * l for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    )


@functools.cache
def masyaril() -> shapely.Geometry:
    return persegi(
        P(M.MASYARIL_HARAM), ukuran("masyaril_haram.panjang"), ukuran("masyaril_haram.lebar")
    )


@functools.cache
def lantai_dasar() -> shapely.Geometry:
    """Badan utama Jamarat beserta sambungannya di ujung barat."""
    utama, barat = P(M.JAMARAT["utama"]), P(M.JAMARAT["atap_barat"])
    sumbu = shapely.LineString([shapely.centroid(barat), shapely.centroid(utama)])
    lintang = P(M.JAMARAT["lintang_barat"]).intersection(sumbu.buffer(48, cap_style="flat"))
    return shapely.union_all([utama.buffer(0.2), barat.buffer(0.2), lintang])


def datar() -> list[tuple[str, shapely.Geometry, float]]:
    """Kawasan yang tanahnya diratakan: (nama, tapak, lebar peralihan)."""
    return [
        ("jamarat", lantai_dasar(), 60.0),
        ("namirah", P(M.NAMIRAH), 40.0),
        ("masyaril", masyaril(), 30.0),
    ]


def pita(p: shapely.Geometry, dekat: shapely.Geometry, langkah: float = 9.0) -> list[tuple]:
    """Membaca poligon jalan sebagai pasangan tepi kiri dan kanan.

    Ujung yang menempel ke `dekat` menjadi awal. Kedua ujungnya adalah sisi pendek poligon.
    """
    c = shapely.get_coordinates(shapely.geometry.polygon.orient(p.simplify(0.4), 1))[:-1]
    n = len(c)
    tengah = (c + np.roll(c, -1, 0)) / 2
    jarak = shapely.distance(dekat, shapely.points(tengah))
    a = int(np.argmin(jarak + 0.05 * np.hypot(*(np.roll(c, -1, 0) - c).T)))
    # Ujung satunya: sisi yang membagi keliling paling seimbang.
    sisi = np.hypot(*(np.roll(c, -1, 0) - c).T)
    kumulatif = np.concatenate([[0], np.cumsum(np.roll(sisi, -a))])
    setengah = (kumulatif[1] + kumulatif[-1]) / 2
    calon = [i for i in range(2, n - 1)]
    tengah_sisi = [(kumulatif[i] + kumulatif[i + 1]) / 2 for i in calon]
    b = calon[int(np.argmin(np.abs(np.array(tengah_sisi) - setengah)))]
    r = np.roll(c, -a, 0)
    satu, dua = r[1 : b + 1], np.concatenate([r[b + 1 :], r[:1]])[::-1]
    garis = [shapely.LineString(satu), shapely.LineString(dua)]
    m = max(2, round(max(g.length for g in garis) / langkah))
    t = np.linspace(0, 1, m + 1)
    kiri, kanan = (
        shapely.get_coordinates(shapely.line_interpolate_point(g, t, normalized=True))
        for g in garis
    )
    return list(zip(kiri, kanan, strict=True))


class Tinggi:
    def __init__(self, nama: str = "kisi") -> None:
        from buildings.build import cuplik

        self.kisi = np.load(KELUARAN / f"{nama}.npy")
        self.cuplik = cuplik

    def __call__(self, p) -> np.ndarray:
        p = np.asarray(p, float).reshape(-1, 2)
        return self.cuplik(self.kisi, p[:, 0], p[:, 1])


def b(p) -> list[float]:
    """Titik dunia (x, z) ke sumbu Blender."""
    return [round(float(p[0]), 3), round(float(-p[1]), 3)]


TEBAL_JAMRAH_M = 3.4
"""Tebal dinding jamrah tidak bersumber: tingkat C."""


def elips(d: dict, tambah: float = 0.0, n: int = 40) -> np.ndarray:
    """Penampang dinding jamrah di koordinat dunia, dilebarkan `tambah` meter."""
    s = np.linspace(0, 2 * np.pi, n, endpoint=False)
    u = np.cos(s) * (ukuran("jamarat.dinding_panjang") / 2 + tambah)
    v = np.sin(s) * (TEBAL_JAMRAH_M / 2 + tambah)
    c, k = np.cos(d["putar"]), np.sin(d["putar"])
    x = d["pusat"][0] + u * c - v * k
    y = d["pusat"][1] + u * k + v * c
    return np.column_stack([x, -y])


def jamarat(tanah: Tinggi) -> dict:
    j = {n: P(i) for n, i in M.JAMARAT.items()}
    dasar = lantai_dasar()
    y0 = float(tanah(shapely.get_coordinates(shapely.point_on_surface(dasar)))[0]) + BAWAH_LANTAI_M
    naik = ukuran("jamarat.tinggi_lantai")
    u, w, a = (titik(M.JAMRAH[n]) for n in ("ula", "wustha", "aqabah"))
    dinding = []
    for nama, p, arah in (("ula", u, w - u), ("wustha", w, a - u), ("aqabah", a, a - w)):
        d = arah / np.hypot(*arah)
        # Sudut di sumbu Blender: y = -z.
        dinding.append(
            {"nama": nama, "pusat": b(p), "putar": round(float(np.arctan2(-d[1], d[0])), 4)}
        )
        dinding[-1]["garis"] = [b(q) for q in elips(dinding[-1])]

    ramp = []

    def tambah(nama: str, dekat: shapely.Geometry, lantai: float, buang=None) -> None:
        p = j[nama]
        if buang is not None:
            p = max(shapely.get_parts(p.difference(buang)), key=lambda q: q.area)
        pasangan = pita(p, dekat)
        tengah = np.array([(k + n) / 2 for k, n in pasangan])
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(tengah, axis=0).T))])
        t = s / s[-1]
        t = t * t * (3 - 2 * t) * 0.35 + t * 0.65
        akhir = float(tanah(tengah[-1:])[0]) + 0.15
        atas = y0 + lantai * naik
        z = atas + (akhir - atas) * t
        # Di dekat ujung bawah ramp mengikuti tanah supaya tidak tertimbun.
        z = np.maximum(z, tanah(tengah) + 0.15)
        ramp.append(
            {
                "nama": nama,
                "kiri": [
                    [*b(k), round(float(v), 2)] for (k, _), v in zip(pasangan, z, strict=True)
                ],
                "kanan": [
                    [*b(n), round(float(v), 2)] for (_, n), v in zip(pasangan, z, strict=True)
                ],
                "tanah": np.round(tanah(tengah), 2).tolist(),
            }
        )

    # Lantai tempat tiap ramp bermuara tidak bersumber: tingkat C.
    sumbu = shapely.LineString([a, u])
    lintang_barat = shapely.union_all([j["lintang_utara"], j["lintang_barat"].intersection(dasar)])
    ekor_barat = j["lintang_barat"].difference(dasar)
    j["ekor_barat"] = max(shapely.get_parts(ekor_barat), key=lambda q: q.area)
    # Lintang timur: badan lurusnya datar, ekornya turun ke barat.
    c = shapely.get_coordinates(j["lintang_timur"])
    lurus = shapely.LineString([c[np.argmin(c[:, 1])], c[np.argmax(c[:, 1])]]).buffer(
        34, cap_style="flat"
    )
    badan_timur = j["lintang_timur"].intersection(lurus)
    badan_timur = max(shapely.get_parts(badan_timur), key=lambda q: q.area)
    j["ekor_timur"] = j["lintang_timur"]
    tambah("ramp_barat", j["atap_barat"], 1)
    tambah("ramp_timur", j["lintang_timur"], 1, buang=j["lintang_timur"].buffer(0.1))
    tambah("ramp_tenggara", j["lintang_timur"], 1, buang=j["lintang_timur"].buffer(0.1))
    tambah("ekor_barat", dasar, 2)
    tambah("ekor_timur", badan_timur, 3, buang=badan_timur.buffer(0.1))
    tambah("ramp_utara", badan_timur, 3, buang=badan_timur.buffer(0.1))
    tambah(
        "ramp_selatan",
        badan_timur,
        3,
        buang=shapely.union_all([badan_timur.buffer(0.1), j["lintang_timur"].buffer(0.1)]),
    )

    utama = j["utama"]
    sambung_timur = badan_timur.intersection(
        shapely.union_all([j["ramp_timur"], j["ramp_tenggara"], utama]).buffer(30)
    )
    susunan = {
        1: ([utama, dasar, sambung_timur], ("ramp_barat", "ramp_timur", "ramp_tenggara")),
        2: ([utama, lintang_barat], ("ekor_barat",)),
        3: ([utama, badan_timur], ("ekor_timur", "ramp_utara", "ramp_selatan")),
        4: ([utama], ()),
    }
    lubang = shapely.union_all([shapely.Polygon(elips(d, 4.2)) for d in dinding])
    dek = []
    for lantai, (bagian, jalan) in susunan.items():
        p = shapely.union_all([q.buffer(0.3) for q in bagian]).buffer(-0.3)
        p = shapely.union_all([q for q in shapely.get_parts(p) if q.area > 60]).simplify(0.15)
        p = p.difference(lubang)
        mulut = shapely.union_all([j[n].buffer(1.2) for n in jalan]) if jalan else shapely.Point()
        pagar = shapely.line_merge(shapely.boundary(p).difference(mulut))
        dek.append(
            {
                "lantai": lantai,
                "bentuk": [cincin(q) for q in shapely.get_parts(p)],
                "pagar": [
                    [b(t) for t in shapely.get_coordinates(g)]
                    for g in shapely.get_parts(pagar)
                    if g.length > 0.6
                ],
            }
        )
    pinggir = shapely.get_parts(utama.buffer(-6))
    kolom = []
    for q in pinggir:
        g = q.exterior
        kolom += [
            shapely.get_coordinates(g.interpolate(t, normalized=True))[0]
            for t in np.linspace(0, 1, max(4, round(g.length / 19)), endpoint=False)
        ]
    terlarang = shapely.union_all([shapely.Point(p).buffer(31) for p in (u, w, a)])
    d = (u - a) / np.hypot(*(u - a))
    n = np.array([-d[1], d[0]])
    dalam = utama.buffer(-20)
    lampu = []
    for i in range(-30, 31):
        for k in range(-6, 7):
            q = (u + a) / 2 + d * i * 13 + n * k * 13
            t = shapely.Point(q)
            if utama.buffer(-3).contains(t) and not terlarang.buffer(-12).contains(t):
                lampu.append(b(q))
            if i % 2 == 0 and k % 2 == 0 and dalam.contains(t) and not terlarang.contains(t):
                kolom.append(q)
    return {
        "y0": round(y0, 2),
        "dasar": [cincin(q) for q in shapely.get_parts(dasar)],
        "dek": dek,
        "ramp": ramp,
        "eskalator": [cincin(P(i).simplify(0.3)) for i in M.ESKALATOR],
        "tanah_eskalator": [
            round(float(tanah(shapely.get_coordinates(P(i))).min()), 2) for i in M.ESKALATOR
        ],
        "kanopi": [cincin(P(i)) for i in M.KANOPI],
        "dinding": dinding,
        "kolom": [b(q) for q in kolom],
        "lampu": lampu,
        "sumbu": [b(p) for p in shapely.get_coordinates(sumbu)],
        "tiang_lintang": tiang(badan_timur, tanah) + tiang(j["lintang_utara"], tanah),
    }


def tiang(p: shapely.Geometry, tanah: Tinggi) -> list[list[float]]:
    g = max(shapely.get_parts(p.buffer(-3.5)), key=lambda q: q.area).exterior
    t = [
        shapely.get_coordinates(g.interpolate(s, normalized=True))[0]
        for s in np.linspace(0, 1, max(4, round(g.length / 28)), endpoint=False)
    ]
    return [[*b(q), round(float(h), 2)] for q, h in zip(t, tanah(t), strict=True)]


def namirah(tanah: Tinggi) -> dict:
    p = shapely.geometry.polygon.orient(P(M.NAMIRAH), 1)
    y0 = float(np.median(tanah(shapely.get_coordinates(p.buffer(-10))))) + BAWAH_LANTAI_M
    menara = [shapely.get_coordinates(shapely.centroid(P(i)))[0] for i in M.MENARA_NAMIRAH]
    pusat = shapely.get_coordinates(shapely.centroid(p))[0]
    # OSM mencatat lima dari enam menara. Yang keenam dicerminkan dari menara selatan (tingkat C).
    selatan = max(menara, key=lambda q: q[1])
    c = shapely.get_coordinates(shapely.minimum_rotated_rectangle(p))
    sisi = c[1] - c[0] if np.hypot(*(c[1] - c[0])) > np.hypot(*(c[2] - c[1])) else c[2] - c[1]
    d = sisi / np.hypot(*sisi)
    menara.append(pusat + 2 * d * ((selatan - pusat) @ d) - (selatan - pusat))
    k = shapely.get_coordinates(p)[:-1]
    # Bagian yang menonjol dari dinding adalah gerbang: dua sudut keluar berurutan, 15 sampai 32 m.
    gerbang = []
    for i in range(len(k)):
        q0, q1, q2, q3 = k[i - 1], k[i], k[(i + 1) % len(k)], k[(i + 2) % len(k)]
        belok = lambda s, t, r: (t - s)[0] * (r - t)[1] - (t - s)[1] * (r - t)[0]
        lebar = np.hypot(*(q2 - q1))
        if belok(q0, q1, q2) > 0 and belok(q1, q2, q3) > 0 and 9 < lebar < 34:
            tengah = (q1 + q2) / 2
            v = (q2 - q1) / lebar
            gerbang.append(
                {
                    "titik": b(tengah),
                    "arah": round(float(np.arctan2(-v[1], v[0])), 4),
                    "lebar": round(float(lebar), 2),
                }
            )
    # OSM hanya menunjukkan gerbang yang menonjol. Sisanya di tengah dinding terpanjang (tingkat C).
    n = len(k)
    for i in np.argsort([-np.hypot(*(k[(i + 1) % n] - k[i])) for i in range(n)]):
        if len(gerbang) >= ukuran("namirah.pintu_utama"):
            break
        v = k[(i + 1) % n] - k[i]
        gerbang.append(
            {
                "titik": b((k[i] + k[(i + 1) % n]) / 2),
                "arah": round(float(np.arctan2(-v[1], v[0])), 4),
                "lebar": 18.0,
            }
        )
    return {
        "y0": round(y0, 2),
        "tapak": cincin(p),
        "menara": [b(q) for q in menara],
        "gerbang": gerbang,
        "pusat": b(pusat),
        "arah": round(float(np.arctan2(-d[1], d[0])), 4),
    }


def masyaril_haram(tanah: Tinggi) -> dict:
    p = masyaril()
    c = shapely.get_coordinates(p)[:-1]
    d = (c[0] - c[1]) / np.hypot(*(c[0] - c[1]))
    y0 = float(tanah(shapely.get_coordinates(shapely.centroid(p)))[0]) + BAWAH_LANTAI_M
    return {
        "y0": round(y0, 2),
        "tapak": cincin(p),
        "pusat": b(shapely.get_coordinates(shapely.centroid(p))[0]),
        "arah": round(float(np.arctan2(-d[1], d[0])), 4),
    }


SEL_BUKIT_M = 1.25


@functools.cache
def tepi_bukit() -> shapely.Geometry:
    """Tepi batu di OSM yang dihaluskan, ditambah lereng tanah di kakinya."""
    return P(M.BATU_RAHMAH).buffer(6).buffer(-12).buffer(6).buffer(14)


def gali_bukit(y: np.ndarray) -> np.ndarray:
    """Terrain di bawah model bukit diturunkan, supaya tidak menembus celah di antara batu."""
    from terrain.wilayah import SPASI_M, X0, Z0

    tepi = tepi_bukit()
    x0, z0, x1, z1 = tepi.bounds
    k0, k1 = int((x0 - X0) / SPASI_M), int((x1 - X0) / SPASI_M) + 1
    b0, b1 = int((z0 - Z0) / SPASI_M), int((z1 - Z0) / SPASI_M) + 1
    xx, zz = np.meshgrid(X0 + np.arange(k0, k1) * SPASI_M, Z0 + np.arange(b0, b1) * SPASI_M)
    dalam = shapely.contains_xy(tepi.buffer(-8), xx, zz)
    jarak = shapely.distance(shapely.boundary(tepi), shapely.points(xx, zz))
    y = y.copy()
    y[b0:b1, k0:k1] -= np.where(dalam, np.clip((jarak - 8) / 6, 0, 1) * 5, 0)
    return y


def rahmah(tanah: Tinggi) -> dict:
    """Bukit dipahat ulang: massa dari DEM, bongkah granit dari sel Voronoi bertingkat."""
    batu = P(M.BATU_RAHMAH)
    puncak = titik(M.PUNCAK_RAHMAH)
    tepi = tepi_bukit()
    x0, z0, x1, z1 = tepi.bounds
    xx, zz = np.meshgrid(np.arange(x0, x1, SEL_BUKIT_M), np.arange(z0, z1, SEL_BUKIT_M))
    t = np.column_stack([xx.ravel(), zz.ravel()])
    dalam = shapely.distance(shapely.boundary(tepi), shapely.points(t)) * np.where(
        shapely.contains_xy(tepi, t), 1, -1
    )
    dasar = tanah(t)
    acak = np.random.default_rng(1609)
    kasar = np.zeros(len(t))
    from scipy.spatial import cKDTree

    # Tiap ukuran bongkah: titik acak, tinggi acak per bongkah, dan celah di antara dua yang terdekat.
    for besar, tinggi in ((19.0, 3.4), (8.0, 2.3), (3.6, 1.25)):
        n = int((x1 - x0) * (z1 - z0) / besar**2)
        inti = acak.uniform((x0, z0), (x1, z1), (n, 2))
        angkat = acak.uniform(0.35, 1, n)
        jarak, k = cKDTree(inti).query(t, 2)
        cembung = np.clip((jarak[:, 1] - jarak[:, 0]) / (besar * 0.34), 0, 1)
        kasar += tinggi * angkat[k[:, 0]] * (1 - (1 - cembung) ** 3)
    kuat = np.clip(dalam / 16, 0, 1)
    z = dasar + (kasar - 2.0) * kuat * kuat * (3 - 2 * kuat) - 0.6 * (1 - kuat)
    # Halaman puncak yang rata tempat tugu berdiri.
    pusat_y = float(np.median(tanah(shapely.get_coordinates(P(M.PLAZA_RAHMAH)))))
    puncak_y = pusat_y + ukuran("jabal_rahmah.naik")
    r = np.hypot(t[:, 0] - puncak[0], t[:, 1] - puncak[1])
    rata = np.clip((15 - r) / 4, 0, 1)
    z = z * (1 - rata) + puncak_y * rata
    z = np.where(r > 11, np.minimum(z, puncak_y + 1.2 - (r - 11) * 0.02), z)

    # Tangga: garis OSM dihaluskan, anak tangga mengikuti lereng dan batunya dipotong rata.
    garis = shapely.LineString(ke_dunia(unsur()[f"way/{M.TANGGA_RAHMAH}"]["garis"]))
    ujung = shapely.get_coordinates(garis)
    if np.hypot(*(ujung[0] - puncak)) < np.hypot(*(ujung[-1] - puncak)):
        ujung = ujung[::-1]
    arah_puncak = (ujung[-1] - puncak) / np.hypot(*(ujung[-1] - puncak))
    garis = shapely.LineString([*ujung, puncak + arah_puncak * 9])
    s = np.arange(0, garis.length, 0.42)
    jalur = shapely.get_coordinates(shapely.line_interpolate_point(garis, s))
    h = gaussian_filter1d(tanah(jalur), 14, mode="nearest")
    h = np.maximum.accumulate(h)
    h = h[0] + (h - h[0]) * (puncak_y - h[0]) / max(h[-1] - h[0], 1e-6)
    d = shapely.distance(garis, shapely.points(t))
    k = np.clip(
        np.rint(shapely.line_locate_point(garis, shapely.points(t)) / 0.42).astype(int),
        0,
        len(h) - 1,
    )
    lebar = np.clip((d - 2.6) / 3.2, 0, 1)
    z = np.where(
        rata < 0.5,
        np.minimum(z, h[k] - 0.25 + lebar * 40 * (lebar > 0)) * (d < 5.8) + z * (d >= 5.8),
        z,
    )
    baris, kolom = xx.shape
    sah = dalam.reshape(xx.shape) > -1
    tepi_y = tanah(t).reshape(xx.shape)
    z = z.reshape(xx.shape)
    # Di tepinya bukit masuk ke dalam tanah, jadi tidak ada celah.
    z = np.where(dalam.reshape(xx.shape) < 1.5, tepi_y - 0.8, z)
    return {
        "x0": round(float(x0), 3),
        "y0": round(float(-z0), 3),
        "sel": SEL_BUKIT_M,
        "kisi": np.round(z, 2).tolist(),
        "sah": sah.astype(int).tolist(),
        "celah": np.round(np.clip((z - gaussian_filter(z, 2.2)) / 1.6 + 0.5, 0, 1), 2).tolist(),
        "puncak": [*b(puncak), round(puncak_y, 2)],
        "tangga": [[*b(q), round(float(v), 3)] for q, v in zip(jalur, h, strict=True)],
        "plaza": cincin(P(M.PLAZA_RAHMAH)),
        "tanah": round(pusat_y, 2),
        "keliling": round(batu.buffer(6).buffer(-12).buffer(6).length, 1),
        "ukuran": [baris, kolom],
    }


@functools.cache
def rel_garis() -> shapely.LineString:
    """Garis tengah rel dari Jamarat ke Arafah: jalur terpendek di antara stasiun ujungnya."""
    simpul: dict[tuple, int] = {}
    asal, tujuan, panjang = [], [], []
    for v in unsur().values():
        if "railway" not in v["tag"] or "garis" not in v:
            continue
        g = ke_dunia(v["garis"])
        for p, q in itertools.pairwise(g):
            i, k = (
                simpul.setdefault((round(float(t[0]), 1), round(float(t[1]), 1)), len(simpul))
                for t in (p, q)
            )
            asal.append(i)
            tujuan.append(k)
            panjang.append(float(np.hypot(*(q - p))) + 1e-3)
    n = len(simpul)
    t = np.array(list(simpul))
    graf = coo_matrix((panjang, (asal, tujuan)), (n, n)).tocsr()
    stasiun = {
        v["tag"].get("name:en", ""): ke_dunia([v["titik"]])[0]
        for v in unsur().values()
        if v["tag"].get("railway") == "station"
    }
    dekat = lambda p: int(np.argmin(np.hypot(*(t - p).T)))
    a, c = dekat(stasiun["Jamarat (Mina Station 3)"]), dekat(stasiun["Arafat 1"])
    jarak, sebelum = dijkstra(graf, directed=False, indices=a, return_predecessors=True)
    if not np.isfinite(jarak[c]):
        # Rel di OSM terputus: ambil simpul terjauh ke timur yang masih tersambung.
        c = int(np.argmax(np.where(np.isfinite(jarak), t[:, 0], -np.inf)))
    jalan = [c]
    while jalan[-1] != a:
        jalan.append(int(sebelum[jalan[-1]]))
    return shapely.LineString(t[jalan[::-1]])


def stasiun_rel() -> list[tuple[str, float]]:
    g = rel_garis()
    hasil = []
    for v in unsur().values():
        if v["tag"].get("railway") != "station":
            continue
        p = shapely.Point(ke_dunia([v["titik"]])[0])
        if g.distance(p) < 80:
            hasil.append((v["tag"]["name:en"], float(g.project(p))))
    return sorted(hasil, key=lambda s: s[1])


def rel(tanah: Tinggi) -> dict:
    g = rel_garis()
    s = np.arange(0, g.length, 15.0)
    p = shapely.get_coordinates(shapely.line_interpolate_point(g, s))
    p = np.column_stack([gaussian_filter1d(p[:, k], 1.2, mode="nearest") for k in (0, 1)])
    y = tanah(p)
    # Rel naik turun pelan; tanah yang menonjol sesaat tidak ikut mengangkatnya.
    halus = gaussian_filter1d(minimum_filter1d(y, 9, mode="nearest"), 12, mode="nearest")
    z = np.maximum(halus, y - 2.5) + ukuran("kereta.tinggi_rel")
    z = gaussian_filter1d(z, 5, mode="nearest")
    return {
        "garis": [
            [*b(q), round(float(v), 2), round(float(t), 2)] for q, v, t in zip(p, z, y, strict=True)
        ],
        "stasiun": [{"nama": n, "di": round(j / 15.0, 3)} for n, j in stasiun_rel()],
        "panjang": round(g.length),
    }


def hira(tanah: Tinggi) -> dict:
    g = shapely.LineString(ke_dunia(unsur()[f"way/{M.JALUR_HIRA}"]["garis"]))
    s = np.arange(0, g.length, 0.6)
    p = shapely.get_coordinates(shapely.line_interpolate_point(g, s))
    h = gaussian_filter1d(tanah(p), 6, mode="nearest") + 0.12
    return {
        "jalur": [[*b(q), round(float(v), 3)] for q, v in zip(p, h, strict=True)],
        "gua": [*b(titik(M.GUA_HIRA)), round(float(tanah([titik(M.GUA_HIRA)])[0]), 2)],
        "panjang": round(g.length, 1),
    }


def wilayah() -> shapely.Geometry:
    """Tapak yang modelnya dibuat di sini, supaya kotak bangunan kota di dalamnya dibuang."""
    jam = [P(i) for i in (*M.JAMARAT.values(), *M.KANOPI, *M.ESKALATOR)]
    g = rel_garis()
    s = np.array([j for _, j in stasiun_rel()])
    peron = [
        shapely.LineString(
            shapely.line_interpolate_point(
                g, np.linspace(max(j - 150, 0), min(j + 150, g.length), 21)
            )
        ).buffer(22, cap_style="flat")
        for j in s
    ]
    return shapely.union_all(
        [
            *(shapely.make_valid(p) for p in jam),
            P(M.NAMIRAH),
            P(M.MASYARIL_HARAM),
            P(M.BATU_RAHMAH).buffer(20),
            g.buffer(7),
            *peron,
        ]
    ).buffer(3)


def main() -> None:
    t = Tinggi()
    data = {
        "jamarat": jamarat(t),
        "namirah": namirah(t),
        "masyaril": masyaril_haram(t),
        "rahmah": rahmah(Tinggi("kisi-asli")),
        "rel": rel(t),
        "hira": hira(t),
    }
    (KELUARAN / "denah-masyair.json").write_text(json.dumps(data), encoding="utf-8")
    j = data["jamarat"]
    print(
        "jamarat y0",
        j["y0"],
        "kolom",
        len(j["kolom"]),
        "lampu",
        len(j["lampu"]),
        [(r["nama"], len(r["kiri"]), r["kiri"][0][2], r["kiri"][-1][2]) for r in j["ramp"]],
    )
    print(
        "namirah",
        data["namirah"]["y0"],
        len(data["namirah"]["menara"]),
        "gerbang",
        len(data["namirah"]["gerbang"]),
    )
    print(
        "rahmah",
        data["rahmah"]["ukuran"],
        data["rahmah"]["puncak"],
        data["rahmah"]["tanah"],
        data["rahmah"]["keliling"],
        len(data["rahmah"]["tangga"]),
    )
    print("rel", data["rel"]["panjang"], data["rel"]["stasiun"])
    print("hira", data["hira"]["panjang"], data["hira"]["jalur"][0], data["hira"]["jalur"][-1])


if __name__ == "__main__":
    main()
