"""Menyusun GLB landmark menjadi tileset: bentuk kasar dari jauh, bagian rinci saat didekati."""

import json

from terrain.fetch import KELUARAN

FOLDER = KELUARAN / "landmark"
HARAM = [
    "kaaba",
    "lantai",
    "pelataran",
    "riwaq",
    "gedung-mataf",
    "masaa",
    "perluasan",
    "menara",
    "abraj",
]
GALAT_KASAR_M = 34.0
"""Bagian rinci diminta saat selisih bentuknya terlihat, kira-kira 2 sampai 3 km."""
SENDIRI = {
    "jamarat": 90.0,
    "namirah": 60.0,
    "masyaril": 22.0,
    "rahmah": 30.0,
    "rel": 60.0,
    "hira": 8.0,
}
"""Landmark di luar Haram dan galat saat belum tampil. Makin besar, makin jauh ia sudah dimuat."""


def kotak(k: list[float]) -> list[float]:
    x0, y0, z0, x1, y1, z1 = k
    # 3D Tiles memakai z ke atas: (x, y, z) dunia menjadi (x, -z, y).
    return [(x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, 0, 0, 0, (z1 - z0) / 2, 0, 0, 0, (y1 - y0) / 2]  # fmt: skip


def gabung(semua: list[list[float]]) -> list[float]:
    return [min(k[i] for k in semua) for i in range(3)] + [max(k[i] for k in semua) for i in range(3, 6)]  # fmt: skip


def main() -> None:
    catatan = json.loads((FOLDER / "catatan.json").read_text(encoding="utf-8"))
    batas = lambda *nama: {"box": kotak(gabung([catatan[n]["kotak"] for n in nama]))}
    haram = {
        "refine": "REPLACE",
        "boundingVolume": batas("massa", *HARAM),
        "geometricError": GALAT_KASAR_M,
        "content": {"uri": "massa.glb"},
        "children": [
            {"boundingVolume": batas(n), "geometricError": 0, "content": {"uri": f"{n}.glb"}}
            for n in HARAM
        ],
    }
    lain = [
        # Simpul kosong di atas isinya, supaya isi baru diminta setelah cukup dekat.
        {
            "refine": "ADD",
            "boundingVolume": batas(n),
            "geometricError": galat,
            "children": [
                {"boundingVolume": batas(n), "geometricError": 0, "content": {"uri": f"{n}.glb"}}
            ],
        }
        for n, galat in SENDIRI.items()
    ]
    tileset = {
        "asset": {
            "version": "1.1",
            "extras": {"sumber": ["osm", "copdem-glo30"], "lisensi": "ODbL-1.0"},
        },
        "geometricError": 4000,
        "root": {
            "refine": "ADD",
            "boundingVolume": batas("massa", *HARAM, *SENDIRI),
            "geometricError": 4000,
            "children": [haram, *lain],
        },
    }
    (FOLDER / "tileset.json").write_text(json.dumps(tileset), encoding="utf-8")
    print({n: catatan[n]["segitiga"] for n in ["massa", *HARAM, *SENDIRI]})


if __name__ == "__main__":
    main()
