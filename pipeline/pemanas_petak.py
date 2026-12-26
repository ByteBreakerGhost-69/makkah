"""Berkas pemanas shader untuk terrain dan kota: satu segitiga dengan susunan atribut yang sama."""

import numpy as np

import tiles_glb
from terrain import glb
from terrain.fetch import KELUARAN


def main() -> None:
    n = 2
    y = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]], np.float32)
    tri = np.array([[[0, 0], [2, 0], [2, 2]], [[0, 0], [2, 2], [0, 2]]])
    (KELUARAN / "terrain" / "pemanas.glb").write_bytes(glb.tulis(glb.bangun(tri, y, n, 1.0)))
    posisi = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0.5]], "<f4")
    data = tiles_glb.tulis(
        {
            "POSITION": posisi,
            "NORMAL": np.array([[0, 0, 127]] * 3, np.int8),
            "TEXCOORD_0": np.array([[0, 0], [900, 0], [0, 900]], "<u2"),
            "COLOR_0": np.array([[200, 190, 170, 90]] * 3, np.uint8),
        },
        np.array([[0, 1, 2]]),
        [0, 0, 0],
        {"name": "kota"},
    )
    (KELUARAN / "kota" / "pemanas.glb").write_bytes(data)
    data = tiles_glb.tulis(
        {
            "POSITION": posisi,
            "TEXCOORD_0": np.array([[0, 0], [900, 0], [0, 900]], "<u2"),
            "COLOR_0": np.array([[60, 0, 90, 255]] * 3, np.uint8),
        },
        np.array([[0, 1, 2]]),
        [0, 0, 0],
        {"name": "jalan"},
    )
    (KELUARAN / "jalan" / "pemanas.glb").write_bytes(data)


if __name__ == "__main__":
    main()
