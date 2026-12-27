"""Peta halangan setinggi badan di sekitar Haram: masjid dari GLB, kota dari tapak bangunan.

Pakai: python -m landmarks.halangan [haram] (setelah landmark dan bangunan dibangun).
"""

import gzip
import json
import struct
import sys

import numpy as np
import shapely
from rasterio import Affine
from rasterio.features import rasterize

from buildings import clean
from buildings.build import masih_ada
from osm.bagian import poligon, semua, wilayah_landmark
from terrain import mask
from terrain.fetch import KELUARAN

SEL_M = 0.4
SETENGAH_M = 1000.0
BAWAH_M, ATAS_M = 0.35, 1.75
GLB = ("kaaba", "pelataran", "riwaq", "gedung-mataf", "masaa", "perluasan", "menara", "abraj")


def segitiga(nama: str):
    """Semua segitiga dunia sebuah GLB, termasuk instans."""
    isi = (KELUARAN / "landmark" / f"{nama}.glb").read_bytes()
    panjang = struct.unpack("<I", isi[12:16])[0]
    dok, biner = json.loads(isi[20 : 20 + panjang]), isi[28 + panjang :]
    tipe = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
    banyak = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "VEC2": 2}

    def larik(i: int) -> np.ndarray:
        a = dok["accessors"][i]
        v = dok["bufferViews"][a["bufferView"]]
        k = banyak[a["type"]]
        awal = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(biner, tipe[a["componentType"]], a["count"] * k, awal).reshape(-1, k)

    def matriks(t=(0, 0, 0), q=(0, 0, 0, 1), s=(1, 1, 1)) -> np.ndarray:
        x, y, z, w = q
        r = np.array(
            [
                [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
            ]
        )
        m = np.eye(4)
        m[:3, :3] = r * np.asarray(s)
        m[:3, 3] = t
        return m

    def jalan(i: int, induk: np.ndarray):
        n = dok["nodes"][i]
        m = induk @ matriks(
            n.get("translation", (0, 0, 0)),
            n.get("rotation", (0, 0, 0, 1)),
            n.get("scale", (1, 1, 1)),
        )
        if "mesh" in n:
            salinan = [m]
            ada = n.get("extensions", {}).get("EXT_mesh_gpu_instancing")
            if ada:
                at = {k: larik(v) for k, v in ada["attributes"].items()}
                jumlah = len(next(iter(at.values())))
                salinan = [
                    m
                    @ matriks(
                        at["TRANSLATION"][j] if "TRANSLATION" in at else (0, 0, 0),
                        at["ROTATION"][j] if "ROTATION" in at else (0, 0, 0, 1),
                        at["SCALE"][j] if "SCALE" in at else (1, 1, 1),
                    )
                    for j in range(jumlah)
                ]
            for p in dok["meshes"][n["mesh"]]["primitives"]:
                titik = larik(p["attributes"]["POSITION"]).astype(np.float64)
                tri = titik[larik(p["indices"]).reshape(-1, 3)]
                for s in salinan:
                    yield tri @ s[:3, :3].T + s[:3, 3]
        for a in n.get("children", []):
            yield from jalan(a, m)

    for akar in dok["scenes"][0]["nodes"]:
        yield from jalan(akar, np.eye(4))


def penampang() -> list:
    """Garis potong tiap segitiga di beberapa ketinggian badan, sebagai ruas tipis."""
    hasil = []
    for nama in GLB:
        for tri in segitiga(nama):
            for h in np.linspace(BAWAH_M, ATAS_M, 5):
                y = tri[:, :, 1] - h
                kena = (y.min(1) < 0) & (y.max(1) > 0)
                if not kena.any():
                    continue
                t, yy = tri[kena], y[kena]
                ujung = []
                for a, b in ((0, 1), (1, 2), (2, 0)):
                    beda = yy[:, a] - yy[:, b]
                    silang = (yy[:, a] > 0) != (yy[:, b] > 0)
                    k = np.where(silang, yy[:, a] / np.where(beda == 0, 1, beda), np.nan)
                    ujung.append(t[:, a] + (t[:, b] - t[:, a]) * k[:, None])
                u = np.stack(ujung, 1)[:, :, [0, 2]]
                ada = ~np.isnan(u[:, :, 0])
                pakai = ada.sum(1) == 2
                hasil.append(u[pakai][ada[pakai]].reshape(-1, 2, 2))
    ruas = np.concatenate(hasil)
    panjang = np.linalg.norm(ruas[:, 0] - ruas[:, 1], axis=1)
    return shapely.linestrings(ruas[panjang > 0.01])


def main() -> None:
    n = int(2 * SETENGAH_M / SEL_M)
    transform = Affine(SEL_M, 0, -SETENGAH_M, 0, SEL_M, -SETENGAH_M)
    masjid = penampang()
    landmark = wilayah_landmark()
    baris, tapak = mask.baca_overture("bangunan", "dataset")
    dekat = np.flatnonzero(_dekat(tapak))
    kota, asal = clean.rapikan(mask.ke_dunia(tapak[dekat]))
    pusat = shapely.point_on_surface(kota)
    warna = np.load(KELUARAN / "warna.npy").astype(np.float32)
    ada = masih_ada(
        warna, shapely.get_x(pusat), shapely.get_y(pusat), [baris[dekat[i]][0] for i in asal]
    )
    kota = kota[ada & ~shapely.contains(landmark, pusat)]
    # Bagian masjid yang isinya tidak dibuat dianggap padat, supaya orang tidak masuk ke ruang kosong.
    denah = json.loads((KELUARAN / "denah.json").read_text(encoding="utf-8"))
    aula = shapely.Polygon([(x, -y) for x, y in denah["aula"]["luar"]])
    u = semua()
    padat = [
        poligon(u["relation/12795517"]).difference(aula.buffer(0.5)),
        poligon(u["relation/12790673"]),
        poligon(u["relation/13020659"]),
    ]
    peta = rasterize(
        [*masjid, *kota, *padat], (n, n), transform=transform, all_touched=True, dtype="uint8"
    )
    byte = tulis("halangan", peta, SEL_M, -SETENGAH_M, -SETENGAH_M)
    np.save(KELUARAN / "halangan.npy", peta)
    print(len(masjid), "ruas masjid,", len(kota), "gedung,", byte, "byte")
    if "haram" not in sys.argv[1:]:
        masyair()


def tulis(nama: str, peta: np.ndarray, sel: float, x0: float, z0: float) -> int:
    kepala = struct.pack("<IIfff", 0x474C4148, len(peta), sel, x0, z0)
    biner = kepala + np.packbits(peta.ravel(), bitorder="little").tobytes()
    tujuan = KELUARAN / "aset" / f"{nama}.bin"
    tujuan.write_bytes(gzip.compress(biner, 9, mtime=0))
    return tujuan.stat().st_size


KAWASAN = {
    "jamarat": (4740, 160, 700),
    "mina": (6900, 900, 900),
    "masyaril": (8950, 4017, 450),
    "namirah": (14540, 7690, 450),
    "rahmah": (16380, 7490, 900),
}
"""Kawasan manasik yang bisa dijelajahi berjalan kaki: pusat x, z, dan setengah sisi dalam meter."""
SEL_KAWASAN_M = 0.5


def masyair() -> None:
    from buildings.build import susun
    from landmarks import denah_masyair as d
    from osm import masyair as M

    for lama in (KELUARAN / "aset").glob("pejal_*.bin"):
        lama.unlink()
    denah = json.loads((KELUARAN / "denah-masyair.json").read_text(encoding="utf-8"))
    titik = lambda daftar, r: [shapely.Point(p[0], -p[1]).buffer(r, 4) for p in daftar]
    j = denah["jamarat"]
    pejal = [
        *titik(j["kolom"], 1.15),
        *(shapely.Polygon(d.elips(w, 4.4)) for w in j["dinding"]),
        *(d.P(i) for i in M.ESKALATOR),
        d.P(M.NAMIRAH),
        d.masyaril(),
        *titik([denah["rahmah"]["puncak"]], 1.7),
        *titik([p for p in denah["rel"]["garis"][::2]], 1.05),
    ]
    kota = np.concatenate([np.array(pejal, dtype=object), susun()[0].tapak])
    pohon = shapely.STRtree(kota)
    for nama, (x, z, s) in KAWASAN.items():
        n = int(2 * s / SEL_KAWASAN_M)
        isi = kota[pohon.query(shapely.box(x - s, z - s, x + s, z + s), "intersects")]
        t = Affine(SEL_KAWASAN_M, 0, x - s, 0, SEL_KAWASAN_M, z - s)
        peta = rasterize(list(isi), (n, n), transform=t, dtype="uint8")
        # Letak kawasan ada di nama berkasnya, jadi mesin tahu kapan harus mengunduhnya.
        byte = tulis(f"pejal_{x}_{z}_{s}", peta, SEL_KAWASAN_M, x - s, z - s)
        print(nama, len(isi), "tapak,", byte, "byte")


def _dekat(tapak: np.ndarray) -> np.ndarray:
    p = mask.ke_dunia(shapely.centroid(tapak))
    return (np.abs(shapely.get_x(p)) < SETENGAH_M + 60) & (
        np.abs(shapely.get_y(p)) < SETENGAH_M + 60
    )


if __name__ == "__main__":
    main()
