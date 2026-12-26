"""Menyusun GLB landmark menjadi tileset: bentuk kasar dari jauh, bagian rinci saat didekati."""

import json

from terrain.fetch import KELUARAN

FOLDER = KELUARAN / "landmark"
RINCI = ["kaaba", "lantai", "riwaq", "gedung-mataf", "masaa", "perluasan", "menara", "abraj"]
GALAT_KASAR_M = 34.0
"""Bagian rinci diminta saat selisih bentuknya terlihat, kira-kira 2 sampai 3 km."""


def kotak(k: list[float]) -> list[float]:
    x0, y0, z0, x1, y1, z1 = k
    # 3D Tiles memakai z ke atas: (x, y, z) dunia menjadi (x, -z, y).
    return [(x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, 0, 0, 0, (z1 - z0) / 2, 0, 0, 0, (y1 - y0) / 2]  # fmt: skip


def main() -> None:
    catatan = json.loads((FOLDER / "catatan.json").read_text(encoding="utf-8"))
    semua = [catatan["massa"]["kotak"], *(catatan[n]["kotak"] for n in RINCI)]
    batas = [min(k[i] for k in semua) for i in range(3)] + [
        max(k[i] for k in semua) for i in range(3, 6)
    ]
    tileset = {
        "asset": {"version": "1.1", "extras": {"sumber": ["osm"], "lisensi": "ODbL-1.0"}},
        "geometricError": 400,
        "root": {
            "refine": "REPLACE",
            "boundingVolume": {"box": kotak(batas)},
            "geometricError": GALAT_KASAR_M,
            "content": {"uri": "massa.glb"},
            "children": [
                {
                    "boundingVolume": {"box": kotak(catatan[n]["kotak"])},
                    "geometricError": 0,
                    "content": {"uri": f"{n}.glb"},
                }
                for n in RINCI
            ],
        },
    }
    (FOLDER / "tileset.json").write_text(json.dumps(tileset), encoding="utf-8")
    print({n: catatan[n]["segitiga"] for n in ["massa", *RINCI]})


if __name__ == "__main__":
    main()
