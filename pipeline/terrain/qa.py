"""Angka kriteria PRD-07 dan halaman sebelum-sesudah di docs/qa/terrain.html."""

import json

import numpy as np
import rasterio
import shapely
from scipy.spatial.distance import cdist

from fetch import AKAR
from terrain.fetch import ID_SUMBER
from terrain.koreksi import Koreksi
from terrain.wilayah import SPASI_M, X0, Z0

QA = AKAR / "docs" / "qa"
RADIUS_KAABAH_M = 400
LUAS_TAPAK_MINIMAL_M2 = 400
"""Setengah sel DEM. Gedung yang lebih kecil tidak terbaca sebagai tonjolan tersendiri."""


def tonjolan_gedung(
    y: np.ndarray, x: np.ndarray, z: np.ndarray, tapak: np.ndarray, radius_m: float
) -> dict[int, float]:
    """Tinggi permukaan di tiap tapak terhadap tanah terbuka 10 sampai 70 m di sekelilingnya.

    Tapak dipilih bila sebagian ada dalam `radius_m` dari titik asal. Nilainya persentil 90, jadi
    satu titik kisi di tebing tidak menentukan. Bidang miring membuat lereng rata bernilai nol.
    """
    jarak = shapely.distance(tapak, shapely.Point(0, 0))
    pilih = np.flatnonzero((jarak <= radius_m) & (shapely.area(tapak) >= LUAS_TAPAK_MINIMAL_M2))
    bangunan = shapely.union_all(tapak[jarak <= radius_m + 300])
    shapely.prepare(bangunan)
    hasil = {}
    for i in pilih:
        x0, z0, x1, z1 = shapely.bounds(tapak[i])
        kolom = np.flatnonzero((x > x0 - 70) & (x < x1 + 70))
        baris = np.flatnonzero((z > z0 - 70) & (z < z1 + 70))
        xx, zz = np.meshgrid(x[kolom], z[baris])
        titik = shapely.points(xx.ravel(), zz.ravel())
        isi = y[np.ix_(baris, kolom)].ravel().astype(np.float64)
        ke_tapak = shapely.distance(tapak[i], titik)
        cincin = (ke_tapak > 10) & (ke_tapak <= 70)
        terbuka = cincin & ~shapely.contains(bangunan, titik)
        if terbuka.sum() >= 12:
            cincin = terbuka
        dalam = ke_tapak == 0
        if dalam.sum() < 4:
            continue
        m = np.column_stack([xx.ravel(), zz.ravel(), np.ones(xx.size)])
        bidang = np.linalg.lstsq(m[cincin], isi[cincin], rcond=None)[0]
        sisa = isi - m @ bidang
        # Masjidil Haram selebar 800 m, dan tanah selebar itu tidak rata. Jadi acuannya bidang
        # miring ditambah sisa cincin yang terdekat, dibobot kuadrat jarak terbalik.
        bobot = 1 / cdist(m[dalam, :2], m[cincin, :2], "sqeuclidean")
        acuan = bobot @ sisa[cincin] / bobot.sum(axis=1)
        hasil[int(i)] = float(np.percentile(sisa[dalam] - acuan, 90))
    return hasil


def sekitar_kaabah(kisi: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Potongan kisi 8,5 m selebar 1,7 km beserta x dan z-nya."""
    sel = 100
    b, k = round(-Z0 / SPASI_M), round(-X0 / SPASI_M)
    geser = np.arange(-sel, sel + 1)
    potong = kisi[b - sel : b + sel + 1, k - sel : k + sel + 1]
    return potong, X0 + (k + geser) * SPASI_M, Z0 + (b + geser) * SPASI_M


def angka(k: Koreksi, tapak: np.ndarray) -> dict:
    """`tapak` di koordinat dunia."""
    asli, tanah = k.asli.tinggi.astype(np.float64), k.tanah.tinggi.astype(np.float64)
    turun = (asli - tanah)[k.masker]
    sebelum, sesudah = (
        tonjolan_gedung(*sekitar_kaabah(d.di_kisi()), tapak, RADIUS_KAABAH_M)
        for d in (k.asli, k.tanah)
    )
    return {
        "sel_terisi_persen": round(float(k.masker.mean() * 100), 1),
        "rmse_di_luar_masker_m": float(np.sqrt(np.mean((tanah - asli)[~k.masker] ** 2))),
        "gedung_400m_diperiksa": len(sesudah),
        "gedung_400m_di_atas_3m_sebelum": sum(v > 3 for v in sebelum.values()),
        "gedung_400m_di_atas_3m_sesudah": sum(v > 3 for v in sesudah.values()),
        "tonjolan_400m_sebelum_m": round(max(sebelum.values()), 1),
        "tonjolan_400m_sesudah_m": round(max(sesudah.values()), 1),
        "penurunan_di_masker_m": {
            f"p{p}": round(float(np.percentile(turun, p)), 1) for p in (5, 50, 95, 100)
        },
    }


WARNA = np.array(
    [
        [86, 106, 98],
        [132, 140, 110],
        [186, 172, 130],
        [170, 134, 98],
        [140, 106, 84],
        [232, 226, 218],
    ]
)


def _relief(y: np.ndarray, rendah: float, tinggi: float) -> np.ndarray:
    dz, dx = np.gradient(y, SPASI_M)
    n = np.stack([-dx, np.full_like(y, 0.6), -dz], -1)
    cahaya = np.array([-0.5, 0.7, -0.5]) / np.linalg.norm([0.5, 0.7, 0.5])
    terang = np.clip((n / np.linalg.norm(n, axis=-1, keepdims=True)) @ cahaya, 0, 1)
    t = np.clip((y - rendah) / (tinggi - rendah), 0, 1) * (len(WARNA) - 1)
    warna = np.stack([np.interp(t, np.arange(len(WARNA)), WARNA[:, c]) for c in range(3)], -1)
    return np.clip(warna * (0.35 + 0.95 * terang[..., None]), 0, 255).astype(np.uint8)


def _beda(d: np.ndarray) -> np.ndarray:
    """Merah: diturunkan. Biru: dinaikkan. Penuh di 20 m."""
    t = np.clip(d / 20, -1, 1)[..., None]
    putih, merah, biru = (
        np.array(w, float) for w in ([244, 241, 236], [160, 40, 30], [35, 80, 150])
    )
    return np.where(t > 0, putih + (merah - putih) * t, putih - (biru - putih) * t).astype(np.uint8)


def _simpan(nama: str, gambar: np.ndarray) -> None:
    (QA / "terrain").mkdir(parents=True, exist_ok=True)
    tinggi, lebar = gambar.shape[:2]
    with rasterio.open(
        QA / "terrain" / nama,
        "w",
        driver="JPEG",
        height=tinggi,
        width=lebar,
        count=3,
        dtype="uint8",
        quality=88,
    ) as f:
        f.write(np.moveaxis(gambar, -1, 0))


KAWASAN = [
    ("haram", "Kawasan Haram", 0, 0, 850, 3),
    ("kota", "Pusat kota", 500, 0, 4000, 1),
    ("mina", "Mina dan Muzdalifah", 7300, 2000, 4000, 1),
]


def koma(nilai: float, desimal: int) -> str:
    return f"{nilai:.{desimal}f}".replace(".", ",")


def halaman(k: Koreksi, laporan: dict) -> None:
    asli, tanah = k.asli.di_kisi(), k.tanah.di_kisi()
    bagian = []
    for id_, judul, x, z, radius, ulang in KAWASAN:
        b, c = round((z - Z0) / SPASI_M), round((x - X0) / SPASI_M)
        r = round(radius / SPASI_M)
        potong = np.s_[b - r : b + r + 1, c - r : c + r + 1]
        rendah, tinggi = np.percentile(asli[potong], [1, 98])
        for versi, isi in (
            ("sebelum", _relief(asli[potong], rendah, tinggi)),
            ("sesudah", _relief(tanah[potong], rendah, tinggi)),
            ("beda", _beda(asli[potong] - tanah[potong])),
        ):
            _simpan(f"{id_}-{versi}.jpg", isi.repeat(ulang, 0).repeat(ulang, 1))
        bagian.append(
            BAGIAN.format(id=id_, judul=judul, lebar=f"{2 * radius / 1000:.1f}".replace(".", ","))
        )

    sumber = json.loads((AKAR / "data" / "sumber.json").read_text(encoding="utf-8"))["sumber"]
    copernicus = next(s for s in sumber if s["id"] == ID_SUMBER)
    baris = "".join(
        "<tr><td>{tingkat}</td><td>{petak}</td><td>{segitiga}</td><td>{segitiga_maks}</td>"
        "<td>{mb}</td><td>{galat}</td></tr>".format(
            mb=koma(t["byte"] / 1e6, 1), galat=koma(t["galat_m"], 2), **t
        )
        for t in laporan["tingkat"]
    )
    templat = (AKAR / "pipeline" / "terrain" / "halaman.html").read_text(encoding="utf-8")
    ganti = {
        "BAGIAN": "\n".join(bagian),
        "TINGKAT": baris,
        "TERISI": koma(laporan["sel_terisi_persen"], 1),
        "RMSE": koma(laporan["rmse_di_luar_masker_m"], 3),
        "SEBELUM": koma(laporan["tonjolan_400m_sebelum_m"], 1),
        "SESUDAH": koma(laporan["tonjolan_400m_sesudah_m"], 1),
        "DIPERIKSA": str(laporan["gedung_400m_diperiksa"]),
        "ATRIBUSI": "<br>".join(
            [
                *copernicus["atribusi"],
                "Masker gedung: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)",
            ]
        ),
    }
    for kunci, nilai in ganti.items():
        templat = templat.replace(f"[[{kunci}]]", nilai)
    (QA / "terrain.html").write_text(templat, encoding="utf-8", newline="\n")


BAGIAN = """<section>
<h2>{judul} <small>lebar {lebar} km, utara di atas</small></h2>
<div class="dua">
<figure><div class="banding" style="--p:50%"><img src="terrain/{id}-sebelum.jpg" alt="{judul}, DEM asli"><img class="atas" src="terrain/{id}-sesudah.jpg" alt="{judul}, tinggi tanah hasil koreksi"><input type="range" min="0" max="100" value="50" aria-label="Geser batas sebelum dan sesudah, {judul}"></div><figcaption>Kiri garis: sesudah. Kanan garis: sebelum.</figcaption></figure>
<figure><img src="terrain/{id}-beda.jpg" alt="Selisih tinggi, {judul}"><figcaption>Merah diturunkan, biru dinaikkan, warna penuh di 20 m.</figcaption></figure>
</div>
</section>"""
