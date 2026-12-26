"""Bangunan kota: dari tapak Overture sampai petak GLB bertingkat. Pakai: python -m buildings.build

Petak memakai penambahan, bukan penggantian: petak kasar memuat gedung terbesar, petak halus
menambahkan gedung yang lebih kecil. Jadi tidak ada gedung yang berganti bentuk saat didekati.
"""

import hashlib
import json
import shutil
import time

import duckdb
import numpy as np
import shapely
from scipy.ndimage import map_coordinates

import tiles_glb
from buildings import clean, extrude, height
from buildings import tenda as perkemahan
from fetch import AKAR
from osm.bagian import wilayah_landmark
from terrain import mask
from terrain.fetch import KELUARAN, baca
from terrain.mesh import fokus
from terrain.wilayah import SISI_M, SPASI_M, TINGKAT, X0, Z0

FOLDER = KELUARAN / "kota"
KEDALAMAN_FOKUS_M, KEDALAMAN_LUAR_M = 1.0, 4.5
"""Dinding ditanam sedalam galat terrain, supaya tidak melayang di petak yang kasar."""
TENDA = 255
"""Nilai benih yang mematikan jendela: tenda, gudang, dan atap terbuka."""
KREM = np.array(
    [
        [226, 216, 198], [214, 200, 176], [236, 230, 218], [203, 186, 160], [222, 208, 190],
        [196, 180, 158], [232, 222, 206], [210, 196, 180], [188, 168, 142], [218, 210, 200],
    ],
    np.float64,
)  # fmt: skip
TINGKAT_MIN = 2
DINDING_TENDA_M = 3.0
"""Tinggi tepi atap tenda. Tidak bersumber: tingkat C."""


def benih_dari_id(id_: list[str]) -> np.ndarray:
    return np.array([int(hashlib.md5(i.encode()).hexdigest()[:8], 16) / 2**32 for i in id_])


def srgb(linear: np.ndarray) -> np.ndarray:
    x = np.clip(linear, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)


def cuplik(kisi: np.ndarray, x: np.ndarray, z: np.ndarray, orde: int = 1) -> np.ndarray:
    return map_coordinates(
        kisi, [(z - Z0) / SPASI_M, (x - X0) / SPASI_M], order=orde, mode="nearest"
    )


def masih_ada(warna: np.ndarray, x: np.ndarray, z: np.ndarray, dataset: list[str]) -> np.ndarray:
    """Tapak hasil deteksi mesin yang di citra 2026 sudah menjadi tanah rata.

    Kampung padat berbintik terang-gelap, sedangkan lahan yang diratakan mulus. Jadi yang diukur
    keragaman kecerahan di jendela 60 m.
    """
    from scipy.ndimage import uniform_filter

    terang = warna.mean(-1).astype(np.float32)
    rata = uniform_filter(terang, 7)
    ragam = np.sqrt(np.maximum(uniform_filter(terang**2, 7) - rata**2, 0)) / rata
    mesin = np.array([d.startswith("Microsoft") for d in dataset])
    return ~mesin | (cuplik(ragam, x, z) > AMBANG_RAGAM)


AMBANG_RAGAM = 0.09


def muat() -> dict:
    kolom = "id, class, height, num_floors, min_height, has_parts, dataset"
    baris, tapak = mask.baca_overture("bangunan", kolom)
    bagian, tapak_bagian = mask.baca_overture(
        "bagian", "id, NULL, height, num_floors, min_height, false, dataset"
    )
    induk = {
        b[0]
        for b in duckdb.sql(
            f"SELECT DISTINCT building_id FROM '{mask.extract.berkas('bagian').as_posix()}'"
        ).fetchall()
    }
    # Gedung yang punya bagian tidak diekstrusi dua kali.
    pakai = np.array([b[0] not in induk for b in baris])
    data = [b for b, p in zip(baris, pakai, strict=True) if p] + bagian
    geometri = mask.ke_dunia(np.concatenate([tapak[pakai], tapak_bagian]))
    rapi, asal = clean.rapikan(geometri)
    return {"baris": [data[i] for i in asal], "tapak": rapi, "bagian": asal >= pakai.sum()}


def susun() -> tuple[extrude.Gedung, dict]:
    d = muat()
    tapak, baris = d["tapak"], d["baris"]
    pusat = shapely.point_on_surface(tapak)
    x, z = shapely.get_x(pusat), shapely.get_y(pusat)

    warna = np.load(KELUARAN / "warna.npy").astype(np.float32)
    landmark = wilayah_landmark()
    pengganti = shapely.contains(landmark, pusat)
    ada = masih_ada(warna, x, z, [b[6] for b in baris])
    pilih = ~pengganti & ada
    jumlah = {
        "tapak_sah": len(tapak),
        "diganti_landmark": int(pengganti.sum()),
        "hilang_di_citra": int((~ada & ~pengganti).sum()),
    }
    tapak, x, z = tapak[pilih], x[pilih], z[pilih]
    baris = [b for b, p in zip(baris, pilih, strict=True) if p]

    gedung = shapely.STRtree(tapak)
    arafah = perkemahan.deret(warna, landmark, cuplik)
    arafah = [t for t in arafah if len(gedung.query(t, "intersects")) == 0]
    baris += [
        (f"arafah-{i}", "tenda", None, None, None, False, "citra") for i in range(len(arafah))
    ]
    tapak = np.concatenate(
        [tapak, np.array([shapely.geometry.polygon.orient(t, 1) for t in arafah])]
    )
    pusat = shapely.point_on_surface(tapak)
    x, z = shapely.get_x(pusat), shapely.get_y(pusat)

    benih = benih_dari_id([b[0] for b in baris])
    luas = shapely.area(tapak)
    asli, tanah = baca(KELUARAN / "dem_asli.tif"), baca(KELUARAN / "dem_koreksi.tif")
    from geo.crs import world_to_lon_lat

    lon, lat, _ = world_to_lon_lat(x, 0.0, z)
    selisih = height.cuplik_selisih(asli, tanah, lon, lat)
    angka = lambda k: np.array([b[k] or 0 for b in baris], np.float64)
    tinggi, sumber = height.tinggi(angka(2), angka(3), luas, selisih, benih)

    mina = mask.ke_dunia(np.array([p for p, n in _fokus_bernama() if n == "mina"]))[0].buffer(150)
    tenda = shapely.contains(mina, shapely.points(x, z)) & (sumber == 2) & (luas < 1200)
    tenda |= np.array([b[1] == "tenda" for b in baris])
    tinggi[tenda] = DINDING_TENDA_M
    kelas = [b[1] for b in baris]
    polos = (
        tenda | np.isin([k or "" for k in kelas], ["roof", "hangar", "industrial"]) | (luas > 9000)
    )

    # Kisi akhir terrain, termasuk pelataran masjid yang diratakan.
    y = np.load(KELUARAN / "kisi.npy")
    titik, milik = shapely.get_coordinates(tapak, return_index=True)
    y_titik = cuplik(y, titik[:, 0], titik[:, 1])
    urut = np.argsort(milik, kind="stable")
    awal = np.searchsorted(milik[urut], np.arange(len(tapak)))
    rendah = np.minimum.reduceat(y_titik[urut], awal)
    median = cuplik(y, x, z)
    dekat = shapely.contains(fokus(), shapely.points(x, z))
    melayang = angka(4)
    dasar = np.where(
        melayang > 0,
        median + melayang,
        rendah - np.where(dekat, KEDALAMAN_FOKUS_M, KEDALAMAN_LUAR_M),
    )
    atap = np.maximum(median, rendah) + tinggi

    dinding = (
        KREM[(benih * 9973 % 1 * len(KREM)).astype(int)] + (benih[:, None] * 7919 % 1 - 0.5) * 18
    )
    dinding[tenda] = [240, 238, 232]
    alfa = np.where(polos, TENDA, np.minimum(benih * 254, 253)).astype(np.uint8)
    atap_warna = np.stack([cuplik(warna[..., c], x, z) for c in range(3)], -1)
    g = extrude.Gedung(
        tapak,
        dasar,
        atap,
        np.column_stack([np.clip(dinding, 0, 255), alfa]).astype(np.uint8),
        np.rint(srgb(atap_warna) * 255).astype(np.uint8),
        tenda,
    )
    return g, jumlah | {
        "bangunan": len(tapak),
        "sumber_tinggi": {
            n: int((sumber == i).sum()) for i, n in enumerate(("data", "lantai", "taksiran"))
        },
        "tenda": int(tenda.sum()),
        "tenda_arafah": len(arafah),
        "_": {"x": x, "z": z, "tinggi": tinggi, "luas": luas, "rendah": rendah, "sumber": sumber},
    }


def _fokus_bernama():
    data = json.loads((AKAR / "data" / "kawasan-fokus.geojson").read_text(encoding="utf-8"))
    return [
        (shapely.geometry.shape(f["geometry"]), f["properties"]["id"]) for f in data["features"]
    ]


def tingkat_gedung(tinggi: np.ndarray, luas: np.ndarray) -> np.ndarray:
    """Tingkat petak tempat gedung pertama kali muncul, dari ukuran yang terlihat dari jauh."""
    ukuran = np.sqrt(luas) * 0.5 + tinggi
    return np.select([ukuran >= 70, ukuran >= 36, ukuran >= 20], [2, 3, 4], 5)


GALAT_M = {0: 900.0, 1: 420.0, 2: 64.0, 3: 30.0, 4: 13.0, 5: 0.0}
"""Seberapa besar gedung yang belum tampil. Menentukan kapan petak berikutnya diminta."""

BAHAN = {
    "name": "kota",
    "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.9},
}


def petak(g: extrude.Gedung, info: dict) -> list[dict]:
    if FOLDER.exists():
        shutil.rmtree(FOLDER)
    FOLDER.mkdir(parents=True)
    tingkat = tingkat_gedung(info["tinggi"], info["luas"])
    laporan = []
    kunci = {}
    for l in range(TINGKAT_MIN, TINGKAT):
        ukuran = SISI_M / 2**l
        b = np.clip((info["z"] - Z0) // ukuran, 0, 2**l - 1).astype(int)
        k = np.clip((info["x"] - X0) // ukuran, 0, 2**l - 1).astype(int)
        for i in np.flatnonzero(tingkat == l):
            kunci.setdefault((l, b[i], k[i]), []).append(i)

    def simpul(l: int, b: int, k: int) -> dict | None:
        anak = []
        if l + 1 < TINGKAT:
            anak = [simpul(l + 1, 2 * b + i, 2 * k + j) for i in (0, 1) for j in (0, 1)]
            anak = [a for a in anak if a]
        isi = kunci.get((l, b, k))
        kotak = [a["_kotak"] for a in anak]
        hasil = {"geometricError": GALAT_M[l] if anak else 0}
        if isi:
            m = extrude.mesh(g, isi)
            pusat = np.rint((m["posisi"].min(0) + m["posisi"].max(0)) / 2)
            lokal = (m["posisi"] - pusat).astype("<f4")
            nama = f"{l}-{b}-{k}.glb"
            data = tiles_glb.tulis(
                {
                    "POSITION": lokal,
                    "NORMAL": np.rint(m["normal"] * 127).astype(np.int8),
                    "TEXCOORD_0": np.rint(m["fasad"] * 65535).astype("<u2"),
                    "COLOR_0": m["warna"],
                },
                m["indeks"],
                pusat,
                BAHAN,
            )
            (FOLDER / nama).write_bytes(data)
            hasil["content"] = {"uri": nama}
            kotak.append((m["posisi"].min(0), m["posisi"].max(0)))
            laporan.append(
                {"tingkat": l, "gedung": len(isi), "segitiga": len(m["indeks"]), "byte": len(data)}
            )
        if not kotak:
            return None
        lo = np.min([a for a, _ in kotak], 0)
        hi = np.max([a for _, a in kotak], 0)
        c, s = (lo + hi) / 2, (hi - lo) / 2
        hasil["_kotak"] = (lo, hi)
        hasil["boundingVolume"] = {
            "box": [float(v) for v in (c[0], -c[2], c[1], s[0], 0, 0, 0, s[2], 0, 0, 0, s[1])]
        }
        if anak:
            hasil["children"] = anak
        return hasil

    akar = simpul(0, 0, 0)
    akar["refine"] = "ADD"

    def bersih(t: dict) -> dict:
        t.pop("_kotak", None)
        for a in t.get("children", []):
            bersih(a)
        return t

    sumber = ["copdem-glo30", "osm", "overture-buildings", "sentinel-2"]
    (FOLDER / "tileset.json").write_text(
        json.dumps(
            {
                "asset": {"version": "1.1", "extras": {"sumber": sumber, "lisensi": "ODbL-1.0"}},
                "geometricError": 1800,
                "root": bersih(akar),
            },
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    return laporan


def main() -> None:
    mulai = time.perf_counter()

    def lapor(teks: str) -> None:
        print(f"{time.perf_counter() - mulai:6.1f} s  {teks}", flush=True)

    g, info = susun()
    rinci = info.pop("_")
    lapor(json.dumps(info))
    np.savez_compressed(KELUARAN / "bangunan.npz", dasar=g.dasar, atap=g.atap, **rinci)
    laporan = petak(g, rinci)
    ringkas = {}
    for p in laporan:
        r = ringkas.setdefault(
            p["tingkat"], {"petak": 0, "gedung": 0, "segitiga": 0, "segitiga_maks": 0, "byte": 0}
        )
        r["petak"] += 1
        for k in ("gedung", "segitiga", "byte"):
            r[k] += p[k]
        r["segitiga_maks"] = max(r["segitiga_maks"], p["segitiga"])
    for t in sorted(ringkas):
        lapor(f"tingkat {t}: {ringkas[t]}")
    (KELUARAN / "kota.json").write_text(
        json.dumps(info | {"tingkat": ringkas}, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
