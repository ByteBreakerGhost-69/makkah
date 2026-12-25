"""Penulis GLB kecil untuk petak yang dibuat numpy. Kompresi dilakukan sesudahnya oleh scripts/kemas.ts."""

import json
import struct

import numpy as np

TIPE = {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4"}
KOMPONEN = {"i1": 5120, "u1": 5121, "i2": 5122, "u2": 5123, "u4": 5125, "f4": 5126}


def tulis(
    atribut: dict[str, np.ndarray], indeks: np.ndarray, pusat, bahan: dict, **ekstra
) -> bytes:
    """`atribut` berisi larik (n, k). Bilangan bulat dianggap ternormalisasi, kecuali POSITION."""
    n = len(next(iter(atribut.values())))
    lebar = "u2" if n < 65535 else "u4"
    potongan, tampilan, akses = [], [], []
    letak = 0

    def tambah(larik: np.ndarray, target: int, normalisasi: bool, batas: bool) -> int:
        nonlocal letak
        larik = np.ascontiguousarray(larik)
        ukuran = larik.itemsize * larik.shape[1]
        if target == 34962 and ukuran % 4:
            penuh = np.zeros(
                (len(larik), larik.shape[1] + (4 - ukuran % 4) // larik.itemsize), larik.dtype
            )
            penuh[:, : larik.shape[1]] = larik
            isi, langkah = penuh.tobytes(), penuh.itemsize * penuh.shape[1]
        else:
            isi, langkah = larik.tobytes(), ukuran
        isi += b"\0" * (-len(isi) % 4)
        v = {"buffer": 0, "byteOffset": letak, "byteLength": len(isi), "target": target}
        if target == 34962:
            v["byteStride"] = langkah
        tampilan.append(v)
        a = {
            "bufferView": len(tampilan) - 1,
            "componentType": KOMPONEN[larik.dtype.str[1:]],
            "count": len(larik),
            "type": TIPE[larik.shape[1]],
        }
        if normalisasi:
            a["normalized"] = True
        if batas:
            a["min"], a["max"] = larik.min(0).tolist(), larik.max(0).tolist()
        akses.append(a)
        potongan.append(isi)
        letak += len(isi)
        return len(akses) - 1

    nama = {
        k: tambah(v, 34962, v.dtype.kind in "iu" and k != "POSITION", k == "POSITION")
        for k, v in atribut.items()
    }
    i = tambah(indeks.reshape(-1, 1).astype(f"<{lebar}"), 34963, False, False)
    dokumen = {
        "asset": {"version": "2.0", "generator": "makkah-1-1"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "translation": [float(p) for p in pusat]}],
        "meshes": [{"primitives": [{"attributes": nama, "indices": i, "material": 0}], **ekstra}],
        "materials": [bahan],
        "accessors": akses,
        "bufferViews": tampilan,
        "buffers": [{"byteLength": letak}],
    }
    if any(a.dtype.kind in "iu" and k in ("NORMAL", "POSITION") for k, a in atribut.items()):
        dokumen["extensionsUsed"] = dokumen["extensionsRequired"] = ["KHR_mesh_quantization"]
    teks = json.dumps(dokumen, separators=(",", ":")).encode()
    teks += b" " * (-len(teks) % 4)
    biner = b"".join(potongan)
    return b"".join(
        [
            struct.pack("<4sII", b"glTF", 2, 28 + len(teks) + len(biner)),
            struct.pack("<I4s", len(teks), b"JSON"),
            teks,
            struct.pack("<I4s", len(biner), b"BIN\0"),
            biner,
        ]
    )
