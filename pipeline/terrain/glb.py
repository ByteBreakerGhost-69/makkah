"""Menulis satu petak terrain sebagai GLB, lengkap dengan rok di keempat tepinya."""

import json
import struct

import numpy as np

from terrain.wilayah import SPASI_M, X0, Z0

ROK_M = 20.0


def _rok(titik: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Nomor simpul di tepi dan pasangan (dari, ke) yang searah, dengan petak di sebelah kanannya."""
    b, k = titik[:, 0], titik[:, 1]
    pasangan = []
    for di_tepi, urut, balik in (
        (b == b.min(), k, False),
        (k == k.max(), b, False),
        (b == b.max(), k, True),
        (k == k.min(), b, True),
    ):
        i = np.flatnonzero(di_tepi)
        i = i[np.argsort(urut[i])]
        i = i[::-1] if balik else i
        pasangan.append(np.column_stack([i[:-1], i[1:]]))
    pasangan = np.concatenate(pasangan)
    return np.unique(pasangan), pasangan


def normal_di(y: np.ndarray, b: np.ndarray, k: np.ndarray) -> np.ndarray:
    """Normal dari kisi penuh, jadi dua petak yang bersebelahan punya normal sama di tepinya."""
    b0, b1 = np.maximum(b - 1, 0), np.minimum(b + 1, y.shape[0] - 1)
    k0, k1 = np.maximum(k - 1, 0), np.minimum(k + 1, y.shape[1] - 1)
    dz = (y[b1, k] - y[b0, k]) / ((b1 - b0) * SPASI_M)
    dx = (y[b, k1] - y[b, k0]) / ((k1 - k0) * SPASI_M)
    n = np.column_stack([-dx, np.ones_like(dx), -dz])
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def bangun(tri: np.ndarray, y: np.ndarray, n: int, rok_m: float) -> dict:
    """`tri` berisi (baris, kolom) kisi. Simpul disimpan relatif terhadap tengah petak."""
    lebar = y.shape[1]
    kunci, indeks = np.unique(tri[..., 0] * lebar + tri[..., 1], return_inverse=True)
    titik = np.column_stack(np.divmod(kunci, lebar))
    b, k = titik[:, 0], titik[:, 1]
    tinggi = y[b, k].astype(np.float64)
    pusat = [
        X0 + (k.min() + n / 2) * SPASI_M,
        round(float(tinggi.min() + tinggi.max()) / 2, 1),
        Z0 + (b.min() + n / 2) * SPASI_M,
    ]
    posisi = np.column_stack([X0 + k * SPASI_M, tinggi, Z0 + b * SPASI_M]) - pusat

    normal = normal_di(y, b, k)
    tepi, pasangan = _rok(titik)
    bawah = np.full(len(titik), -1)
    bawah[tepi] = len(titik) + np.arange(len(tepi))
    a, c = pasangan[:, 0], pasangan[:, 1]
    dinding = np.concatenate(
        [np.column_stack([a, c, bawah[c]]), np.column_stack([a, bawah[c], bawah[a]])]
    )
    return {
        "pusat": pusat,
        "posisi": np.concatenate([posisi, posisi[tepi] - [0, rok_m, 0]]).astype("<f4"),
        "normal": np.concatenate([normal, normal[tepi]]),
        "indeks": np.concatenate([indeks.reshape(-1, 3), dinding]),
        "segitiga_permukaan": len(tri),
    }


def tulis(petak: dict) -> bytes:
    posisi, indeks = petak["posisi"], petak["indeks"]
    tipe_indeks = ("<u2", 5123) if len(posisi) < 65535 else ("<u4", 5125)
    normal = np.zeros((len(posisi), 4), np.int8)
    normal[:, :3] = np.rint(petak["normal"] * 127)
    isi = [posisi.tobytes(), normal.tobytes(), indeks.astype(tipe_indeks[0]).tobytes()]
    isi = [i + b"\0" * (-len(i) % 4) for i in isi]
    awal = np.cumsum([0] + [len(i) for i in isi]).tolist()
    dokumen = {
        "asset": {"version": "2.0", "generator": "makkah-1-1 terrain"},
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "translation": petak["pusat"]}],
        "meshes": [
            {
                # Rok ada di akhir indeks, jadi bisa dimatikan untuk menguji celah.
                "extras": {"segitiga_permukaan": petak["segitiga_permukaan"]},
                "primitives": [
                    {"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": 0}
                ],
            }
        ],
        "materials": [
            {
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.42, 0.33, 0.24, 1],
                    "metallicFactor": 0,
                    "roughnessFactor": 1,
                }
            }
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(posisi),
                "type": "VEC3",
                "min": posisi.min(axis=0).tolist(),
                "max": posisi.max(axis=0).tolist(),
            },
            {
                "bufferView": 1,
                "componentType": 5120,
                "normalized": True,
                "count": len(posisi),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": tipe_indeks[1],
                "count": indeks.size,
                "type": "SCALAR",
            },
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": awal[0], "byteLength": len(isi[0]), "target": 34962},
            {
                "buffer": 0,
                "byteOffset": awal[1],
                "byteLength": len(isi[1]),
                "byteStride": 4,
                "target": 34962,
            },
            {"buffer": 0, "byteOffset": awal[2], "byteLength": len(isi[2]), "target": 34963},
        ],
        "buffers": [{"byteLength": awal[3]}],
    }
    teks = json.dumps(dokumen, separators=(",", ":")).encode()
    teks += b" " * (-len(teks) % 4)
    biner = b"".join(isi)
    return b"".join(
        [
            struct.pack("<4sII", b"glTF", 2, 28 + len(teks) + len(biner)),
            struct.pack("<I4s", len(teks), b"JSON"),
            teks,
            struct.pack("<I4s", len(biner), b"BIN\0"),
            biner,
        ]
    )
