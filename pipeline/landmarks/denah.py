"""Menyiapkan denah Haram dan Abraj Al Bait untuk skrip Blender. Pakai: python -m landmarks.denah

Python milik Blender tidak punya pyproj dan shapely, jadi semua koordinat dihitung di sini dan
ditulis ke out/denah.json dalam meter dunia (x timur, y utara; utara = -z dunia).
"""

import json
import math

import numpy as np
import shapely

from fetch import AKAR
from osm.bagian import angka, ke_dunia, poligon, semua
from terrain.fetch import KELUARAN
from ukuran import ukuran

RIWAQ = "way/925367096"
MATAF = "relation/12795517"
MASAA = "relation/12790673"
PERLUASAN = "relation/13020659"
KAABA = "way/103914569"


def xy(titik) -> list[list[float]]:
    """Dari (x, z) dunia ke (x, y) Blender, dibulatkan 1 cm."""
    return [[round(float(x), 2), round(float(-z), 2)] for x, z in titik]


def cincin(p: shapely.Geometry) -> dict:
    """Poligon terbesar dengan luar berlawanan jarum jam di sumbu Blender."""
    p = max(shapely.get_parts(p), key=lambda q: q.area) if p.geom_type != "Polygon" else p
    p = shapely.transform(p, lambda t: t * [1, -1])
    p = shapely.geometry.polygon.orient(p, 1)
    r = [[round(float(x), 2), round(float(y), 2)] for x, y in p.exterior.coords[:-1]]
    d = [[[round(float(x), 2), round(float(y), 2)] for x, y in c.coords[:-1]] for c in p.interiors]
    return {"luar": r, "dalam": d}


def kaaba() -> dict:
    """Tapak dari ukuran empat sisi, diputar supaya sisi pintunya searah tapak OSM."""
    tapak = json.loads((AKAR / "data" / "kaaba-tapak.json").read_text(encoding="utf-8"))["sudut"]
    osm = ke_dunia(semua()[KAABA]["luar"][0])
    # Sudut timur (Hajar Aswad) dan sudut utara (Iraqi) di OSM.
    timur, utara = osm[np.argmax(osm[:, 0])], osm[np.argmin(osm[:, 1])]
    v = np.array([utara[0] - timur[0], -(utara[1] - timur[1])])
    v /= np.linalg.norm(v)
    u = np.array([v[1], -v[0]])
    sudut = {n: (p["u"] * u + p["v"] * v).round(4).tolist() for n, p in tapak.items()}
    return {
        "sudut": sudut,
        "arah_pintu_derajat": round(math.degrees(math.atan2(v[0], v[1])) % 360, 2),
    }


def bagian(id_: list[str] | None = None, wilayah: shapely.Geometry | None = None) -> list[dict]:
    """Bagian bangunan bertingkat sebagai prisma: alas, puncak, bentuk atap, dan warna."""
    hasil = []
    for i, u in semua().items():
        t = u["tag"]
        if "building:part" not in t or not u.get("luar") or (id_ is not None and i not in id_):
            continue
        p = poligon(u)
        puncak = angka(t.get("height"))
        if p.is_empty or puncak is None:
            continue
        if wilayah is not None and not wilayah.contains(p.representative_point()):
            continue
        for q in shapely.get_parts(p):
            if q.geom_type != "Polygon" or q.area < 0.05:
                continue
            hasil.append(
                {
                    "id": i,
                    "nama": t.get("name:en", ""),
                    "bawah": angka(t.get("min_height")) or 0.0,
                    "atas": puncak,
                    "atap": t.get("roof:shape", "flat"),
                    "tinggi_atap": angka(t.get("roof:height")) or 0.0,
                    "warna": t.get("building:colour"),
                    "luas": round(q.area, 1),
                    **cincin(q),
                }
            )
    return sorted(hasil, key=lambda b: (b["id"], b["luar"]))


def menara() -> list[dict]:
    """Pusat dan jenis ketiga belas menara dari kumpulan bagian kecil yang bertumpuk."""
    kumpulan: list[dict] = []
    for b in bagian():
        if b["luas"] > 400:
            continue
        c = np.mean(b["luar"], axis=0)
        for k in kumpulan:
            if np.hypot(*(np.array(k["pusat"]) - c)) < 10:
                k["isi"].append(b)
                break
        else:
            kumpulan.append({"pusat": c.tolist(), "isi": [b]})
    hasil = []
    for k in kumpulan:
        puncak = max(b["atas"] for b in k["isi"])
        if len(k["isi"]) < 30 or puncak > 200:
            continue
        inti = [b for b in k["isi"] if b["luas"] > 15]
        besar = max(inti, key=lambda b: b["luas"])
        c = np.mean(np.array(besar["luar"]), axis=0)
        # Arah satu sisi segi delapan, supaya sisinya sejajar dengan aslinya.
        a, b_ = np.array(besar["luar"][0]), np.array(besar["luar"][1])
        hasil.append(
            {
                "pusat": [round(float(c[0]), 2), round(float(c[1]), 2)],
                "jenis": "perluasan" if puncak > 110 else "lama",
                "putar": round(math.atan2(*(b_ - a)[::-1]), 4),
            }
        )
    hasil.sort(key=lambda m: m["pusat"])
    # Registri: enam menara di tiga gerbang utama lama, tiga di gerbang Fahd dan Safa.
    for m in hasil:
        if m["jenis"] == "perluasan":
            m["tinggi"] = ukuran("haram.menara_tinggi_perluasan_ketiga")
        else:
            x, y = m["pusat"]
            fahd_safa = (x < -190 and y < -100) or x > 90
            m["jenis"] = "fahd-safa" if fahd_safa else "gerbang-utama"
            m["tinggi"] = ukuran(
                "haram.menara_tinggi_fahd_safa"
                if fahd_safa
                else "haram.menara_tinggi_gerbang_utama"
            )
    return hasil


def riwaq() -> dict:
    """Garis dalam dan luar serambi, sama banyak titiknya, dari ujung timur laut ke tenggara."""
    p = ke_dunia(semua()[RIWAQ]["luar"][0])[:-1]
    # Titik 0 sampai 14 menghadap Mataf; sisanya sisi luar dengan urutan terbalik.
    dalam, luar = p[:15], p[15:][::-1]
    # Titik yang hampir segaris dibuang supaya tiap ruas cukup panjang untuk satu lengkungan utuh.
    dalam = shapely.get_coordinates(shapely.simplify(shapely.LineString(dalam), 0.6))
    garis = shapely.LineString(luar)
    # Titik luar dipasangkan ke sudut dalam lewat garis bagi, bukan jarak terdekat.
    pasangan = [luar[0]]
    for i in range(1, len(dalam) - 1):
        a, b, c = dalam[i - 1], dalam[i], dalam[i + 1]
        n1 = np.array([-(b - a)[1], (b - a)[0]]) / np.linalg.norm(b - a)
        n2 = np.array([-(c - b)[1], (c - b)[0]]) / np.linalg.norm(c - b)
        arah = (n1 + n2) / np.linalg.norm(n1 + n2)
        if arah @ b < 0:
            arah = -arah
        potong = shapely.LineString([b, b + arah * 60]).intersection(garis)
        t = shapely.get_coordinates(potong)
        pasangan.append(t[0] if len(t) else b + arah * 20)
    pasangan.append(luar[-1])
    return {"dalam": xy(dalam), "luar": xy(pasangan)}


def aula(mataf: shapely.Geometry, gerbang: np.ndarray) -> dict:
    """Aula lantai dasar sedalam 22 m di sekeliling Mataf, ditambah lorong ke Gerbang Abdulaziz.

    Isi masjid lebih dalam tidak dibuat (tingkat C, PRD-26 bagian MVP).
    """
    lubang = shapely.Polygon(max(shapely.get_parts(mataf), key=lambda q: q.area).interiors[0])
    lorong = shapely.LineString([gerbang * 1.06, [0, 40]]).buffer(8, cap_style="flat")
    isi = shapely.union_all([lubang.buffer(22, join_style="mitre"), lorong]).intersection(
        shapely.union_all([mataf, lubang])
    )
    return {"aula": cincin(isi), "lorong": cincin(lorong)}


LEBAR_PELATARAN_M = 58


def pelataran(u: dict) -> shapely.Geometry:
    """Halaman marmer datar di sekeliling masjid. Dipakai juga untuk meratakan terrain."""
    masjid = shapely.union_all([poligon(u[i]) for i in (MATAF, MASAA, PERLUASAN)])
    penuh = shapely.union_all([shapely.Polygon(q.exterior) for q in shapely.get_parts(masjid)])
    # Membulatkan: melebar jauh lalu menyusut, sehingga celah di antara bangunan ikut tertutup.
    halaman = penuh.buffer(LEBAR_PELATARAN_M + 40).buffer(-40)
    jauh = shapely.union_all([poligon(u["relation/12896421"]).buffer(6)])
    # Lereng Abu Qubais mulai tepat di timur Mas'a.
    lereng = shapely.box(172, -120, 420, 260)
    return shapely.simplify(halaman.difference(jauh).difference(lereng), 1.0)


def kawasan_datar() -> shapely.Geometry:
    """Pelataran beserta seluruh masjid, di koordinat dunia (x, z)."""
    u = semua()
    return shapely.union_all(
        [pelataran(u), *(poligon(u[i]).buffer(2) for i in (MATAF, MASAA, PERLUASAN))]
    )


def main() -> None:
    u = semua()
    pintu = xy(ke_dunia([u["node/4900636561"]["titik"]]))[0]
    abdulaziz = next(
        e for e in u.values() if e["tag"].get("name:en", "").startswith("King Abdul Aziz")
    )
    haram = shapely.union_all(
        [poligon(u[i]) for i in (MATAF, MASAA, PERLUASAN, "relation/1472531")]
    )
    abraj = poligon(u["relation/12896421"]).buffer(30)
    kecil = {b["id"] for b in bagian() if b["luas"] < 400}
    data = {
        "kaaba": kaaba(),
        "hijr": cincin(poligon(u["way/315911894"])),
        "maqam": [
            round(float(v), 3)
            for v in np.mean(xy(ke_dunia(u["way/473301379"]["luar"][0])[:-1]), axis=0)
        ],
        "maqam_tinggi": angka(u["way/473301379"]["tag"]["height"]),
        "pintu": pintu,
        "riwaq": riwaq(),
        **aula(poligon(u[MATAF]), ke_dunia([abdulaziz["titik"]])[0]),
        "pelataran": [
            cincin(q)
            for q in shapely.get_parts(
                pelataran(u).difference(
                    shapely.union_all(
                        [
                            shapely.Polygon(poligon(u[MATAF]).exterior),
                            poligon(u[MASAA]),
                            poligon(u[PERLUASAN]),
                        ]
                    )
                )
            )
            if q.area > 50
        ],
        "mataf": cincin(poligon(u[MATAF])),
        "masaa": cincin(poligon(u[MASAA])),
        "perluasan": cincin(poligon(u[PERLUASAN])),
        "menara": menara(),
        "bagian_haram": [
            b for b in bagian(wilayah=haram.buffer(12)) if b["id"] not in kecil or b["luas"] > 120
        ],
        "bagian_abraj": bagian(wilayah=abraj),
        "abraj": cincin(poligon(u["relation/12896421"])),
        "gerbang": [
            {
                "nama": e["tag"].get("name:en") or e["tag"]["name"],
                "titik": xy(ke_dunia([e["titik"]]))[0],
            }
            for e in u.values()
            if "titik" in e
        ],
    }
    (KELUARAN / "denah.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print({k: (len(v) if hasattr(v, "__len__") else v) for k, v in data.items()})
    print(data["kaaba"], data["maqam"], len(data["riwaq"]["dalam"]), len(data["riwaq"]["luar"]))
    for m in data["menara"]:
        print(m)


if __name__ == "__main__":
    main()
