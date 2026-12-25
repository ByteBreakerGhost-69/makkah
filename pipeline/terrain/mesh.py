"""Quadtree enam tingkat dari kisi 8,5 m, disimpan sebagai GLB dan tileset.json."""

import json
import shutil
from pathlib import Path

import numpy as np
import shapely

from terrain import glb, mask, rtin
from terrain.wilayah import SEL, SISI_M, SPASI_M, TINGKAT, X0, Z0

GALAT_M = [48.0, 24.0, 10.0, 4.0, 2.0, 0.5]
"""Galat tinggi terbesar yang boleh ada per tingkat. Tingkat 3 cukup untuk pinggiran."""
TINGKAT_PINGGIRAN = 3
RADIUS_FOKUS_M = 1500
SUMBER = ["copdem-glo30", "osm", "overture-buildings", "overture-transportation"]


def fokus() -> shapely.Geometry:
    """Haram dan masyair, diperlebar 1,5 km, di koordinat dunia."""
    kawasan = mask.ke_dunia(np.array(mask.poligon_geojson("kawasan-fokus.geojson")))
    return shapely.union_all(shapely.buffer(kawasan, RADIUS_FOKUS_M))


def ambang(y: np.ndarray, e: np.ndarray, n: int, galat: float) -> tuple[float, np.ndarray]:
    """Ambang yang galat terukurnya di bawah batas, beserta galat terukur tiap petak."""
    nilai = galat
    while True:
        beda = np.abs(rtin.permukaan(y, e, nilai, n) - y)
        m = SEL // n
        per_petak = np.zeros((m, m))
        for b in range(m):
            for k in range(m):
                per_petak[b, k] = beda[b * n : (b + 1) * n + 1, k * n : (k + 1) * n + 1].max()
        if per_petak.max() <= galat:
            return nilai, per_petak
        nilai *= max(0.7, 0.97 * galat / per_petak.max())


def bangun(y: np.ndarray, folder: Path) -> dict:
    """Menulis semua petak. Hasilnya sama persis untuk masukan yang sama."""
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    e = rtin.hitung_galat(y, SEL)
    wilayah_fokus = fokus()
    per_tingkat = [ambang(y, e, SEL >> l, GALAT_M[l]) for l in range(TINGKAT)]
    laporan = [
        {"tingkat": l, "petak": 0, "segitiga": 0, "segitiga_maks": 0, "byte": 0, "galat_m": 0.0}
        for l in range(TINGKAT)
    ]

    def petak(l: int, b: int, k: int) -> dict:
        n = SEL >> l
        nilai, galat = per_tingkat[l]
        tri = rtin.segitiga(e, nilai, b * n, k * n, n)
        # Tetangga yang satu tingkat lebih kasar bisa meleset dua kali lipat.
        data = glb.bangun(tri, y, n, max(glb.ROK_M, 3 * GALAT_M[l]))
        nama = f"{l}-{b}-{k}.glb"
        isi = glb.tulis(data)
        (folder / nama).write_bytes(isi)

        kotak_x, kotak_z = X0 + k * n * SPASI_M, Z0 + b * n * SPASI_M
        kotak = shapely.box(kotak_x, kotak_z, kotak_x + n * SPASI_M, kotak_z + n * SPASI_M)
        ada_anak = l < TINGKAT_PINGGIRAN or (l + 1 < TINGKAT and kotak.intersects(wilayah_fokus))
        anak = (
            [petak(l + 1, 2 * b + i, 2 * k + j) for i in (0, 1) for j in (0, 1)] if ada_anak else []
        )
        catatan = laporan[l]
        catatan["petak"] += 1
        catatan["segitiga"] += len(tri)
        catatan["segitiga_maks"] = max(catatan["segitiga_maks"], len(tri))
        catatan["byte"] += len(isi)
        catatan["galat_m"] = max(catatan["galat_m"], round(float(galat[b, k]), 3))

        rendah, tinggi = data["posisi"][:, 1].min(), data["posisi"][:, 1].max()
        px, py, pz = data["pusat"]
        setengah = n * SPASI_M / 2
        tengah_y = py + float(rendah + tinggi) / 2
        # 3D Tiles memakai z ke atas, jadi (x, y, z) dunia menjadi (x, -z, y).
        simpul = {
            "boundingVolume": {
                "box": [px, -pz, tengah_y, setengah, 0, 0, 0, setengah, 0, 0, 0]
                + [float(tinggi - rendah) / 2]
            },
            "geometricError": round(float(galat[b, k]), 3) if anak else 0,
            "content": {"uri": nama},
        }
        if anak:
            simpul["children"] = anak
        return simpul

    akar = petak(0, 0, 0)
    akar["refine"] = "REPLACE"
    tileset = {
        "asset": {"version": "1.1", "extras": {"sumber": SUMBER, "lisensi": "ODbL-1.0"}},
        "geometricError": 2 * GALAT_M[0],
        "root": akar,
    }
    (folder / "tileset.json").write_text(
        json.dumps(tileset, separators=(",", ":")), encoding="utf-8"
    )
    return {"sisi_m": SISI_M, "tingkat": laporan}
