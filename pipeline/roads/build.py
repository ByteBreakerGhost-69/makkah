"""Permukaan jalan di kawasan fokus, menempel di mesh terrain terhalus. Pakai: python -m roads.build

Citra 10 m cukup dari udara, tetapi buram bagi pejalan kaki. Pita ini hanya dimuat saat dekat.
Terowongan dilewati, dan jembatan digambar menempel di tanah karena ketinggiannya tidak tercatat.
"""

import json
import shutil

import numpy as np
import shapely

import tiles_glb
from landmarks.denah import kawasan_datar
from osm.bagian import wilayah_landmark
from terrain import mask, mesh, rtin
from terrain.fetch import KELUARAN
from terrain.wilayah import SEL, SISI_M, SPASI_M, TINGKAT, X0, Z0

FOLDER = KELUARAN / "jalan"
LEBAR_M = {
    "motorway": 14.0,
    "trunk": 12.0,
    "primary": 10.5,
    "secondary": 9.0,
    "tertiary": 8.0,
    "unclassified": 6.5,
    "residential": 6.0,
    "living_street": 5.0,
    "service": 4.5,
    "unknown": 5.0,
    "pedestrian": 8.0,
    "footway": 2.5,
}
"""Tabel bawaan PRD-09, dipakai karena lebar tidak tercatat di data. Tingkat C."""
KAKI = {"pedestrian", "footway"}
LANGKAH_M = 8.0
ANGKAT_M = 0.07
U_MAKS_M, V_MAKS_M, UJUNG_MAKS_M = 32.0, 2048.0, 25.5
PETAK_TINGKAT = 5
GALAT_M = 26.0


def permukaan() -> np.ndarray:
    """Tinggi mesh terrain terhalus di tiap titik kisi."""
    y = np.load(KELUARAN / "kisi.npy")
    e = rtin.hitung_galat(y, SEL)
    n = SEL >> (TINGKAT - 1)
    nilai, _ = mesh.ambang(y, e, n, mesh.GALAT_M[TINGKAT - 1])
    return rtin.permukaan(y, e, nilai, n)


def ruas() -> list[tuple[str, np.ndarray]]:
    baris, garis = mask.baca_overture(
        "jalan", "class, to_json(road_flags)::VARCHAR", "subtype = 'road'"
    )
    dunia = mask.ke_dunia(garis)
    fokus = mesh.fokus()
    larang = shapely.union_all([kawasan_datar(), wilayah_landmark()])
    shapely.prepare(fokus)
    shapely.prepare(larang)
    hasil = []
    for (kelas, tanda), g in zip(baris, dunia, strict=True):
        if kelas not in LEBAR_M or "is_tunnel" in (tanda or "") or not fokus.intersects(g):
            continue
        if larang.intersects(g):
            g = g.difference(larang)
        for bagian in shapely.get_parts(g):
            if bagian.geom_type == "LineString" and bagian.length > 3:
                hasil.append((kelas, bagian))
    return hasil


def pita(kelas: str, g: shapely.LineString, tinggi) -> dict:
    """Titik kiri dan kanan tiap irisan; irisan mengikuti sudut garis dan tiap 8 m di antaranya."""
    g = g.simplify(0.25)
    p = shapely.get_coordinates(shapely.segmentize(g, LANGKAH_M))
    lebar = LEBAR_M[kelas]
    d = np.diff(p, axis=0)
    l = np.hypot(*d.T)
    p, l = p[np.r_[True, l > 1e-3]], l[l > 1e-3]
    if len(p) < 2:
        return {}
    arah = np.diff(p, axis=0) / l[:, None]
    # Kedua ujung diperpanjang sedikit supaya menyatu dengan jalan yang bersambung.
    p = p.copy()
    p[0] -= arah[0] * lebar * 0.22
    p[-1] += arah[-1] * lebar * 0.22
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    n1 = np.column_stack([-arah[:, 1], arah[:, 0]])
    a = np.vstack([n1[:1], n1])
    b = np.vstack([n1, n1[-1:]])
    m = a + b
    m /= np.maximum((m * m).sum(1, keepdims=True) / 2, 0.35)
    tepi = lebar / 2
    kiri, kanan = p - m * tepi, p + m * tepi
    q = np.stack([kiri, kanan], 1).reshape(-1, 2)
    y = tinggi(q)
    ujung = np.minimum(np.minimum(s, s[-1] - s), UJUNG_MAKS_M)
    return {
        "posisi": np.column_stack([q[:, 0], y, q[:, 1]]),
        "u": np.tile([-tepi, tepi], len(p)),
        "v": np.repeat(s % V_MAKS_M if s[-1] >= V_MAKS_M else s, 2),
        "ujung": np.repeat(ujung, 2),
        "setengah": tepi,
        "kaki": kelas in KAKI,
    }


def main() -> None:
    kisi = permukaan()

    def tinggi(q: np.ndarray) -> np.ndarray:
        # Kisi dibelah segitiga oleh mesh; bilinear di dalam satu sel selisihnya di bawah 2 cm.
        k, b = (q[:, 0] - X0) / SPASI_M, (q[:, 1] - Z0) / SPASI_M
        k0, b0 = np.clip(k.astype(int), 0, SEL - 1), np.clip(b.astype(int), 0, SEL - 1)
        fk, fb = k - k0, b - b0
        return (
            kisi[b0, k0] * (1 - fk) * (1 - fb)
            + kisi[b0, k0 + 1] * fk * (1 - fb)
            + kisi[b0 + 1, k0] * (1 - fk) * fb
            + kisi[b0 + 1, k0 + 1] * fk * fb
        )

    urutan = {k: i for i, k in enumerate(LEBAR_M)}
    sisi = SISI_M / 2**PETAK_TINGKAT
    petak: dict[tuple[int, int], list] = {}
    panjang = 0.0
    for kelas, g in ruas():
        r = pita(kelas, g, tinggi)
        if not r:
            continue
        panjang += g.length
        # Jalan besar sedikit di atas jalan kecil, jadi persimpangan tidak berkedip.
        r["posisi"][:, 1] += ANGKAT_M + 0.012 * (len(urutan) - urutan[kelas])
        n = len(r["u"]) // 2
        # Pita dipotong per petak menurut titik tengah tiap ruas.
        tengah = (r["posisi"][:-2:2] + r["posisi"][3::2]) / 2
        kunci = np.column_stack([(tengah[:, 2] - Z0) // sisi, (tengah[:, 0] - X0) // sisi]).astype(
            int
        )
        awal = 0
        for i in range(1, n):
            if i == n - 1 or (kunci[i] != kunci[awal]).any():
                petak.setdefault(tuple(kunci[awal].tolist()), []).append((r, awal, i))
                awal = i
    if FOLDER.exists():
        shutil.rmtree(FOLDER)
    FOLDER.mkdir(parents=True)
    anak, byte, segitiga = [], 0, 0
    for (b, k), isi in sorted(petak.items()):
        posisi, uv, warna, indeks = [], [], [], []
        mulai = 0
        for r, i0, i1 in isi:
            irisan = slice(2 * i0, 2 * i1 + 2)
            p = r["posisi"][irisan]
            m = len(p)
            posisi.append(p)
            uv.append(
                np.column_stack([r["u"][irisan] / U_MAKS_M / 2 + 0.5, r["v"][irisan] / V_MAKS_M])
            )
            warna.append(
                np.column_stack(
                    [
                        np.full(m, r["setengah"] / U_MAKS_M * 255),
                        np.full(m, 255 if r["kaki"] else 0),
                        r["ujung"][irisan] / UJUNG_MAKS_M * 255,
                        np.full(m, 255),
                    ]
                )
            )
            a = mulai + 2 * np.arange(m // 2 - 1)
            indeks += [np.column_stack([a, a + 2, a + 1]), np.column_stack([a + 1, a + 2, a + 3])]
            mulai += m
        posisi, tri = np.concatenate(posisi), np.concatenate(indeks)
        # Menghadap ke atas.
        t = posisi[tri]
        turun = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 1] < 0
        tri[turun] = tri[turun][:, [0, 2, 1]]
        lo, hi = posisi.min(0), posisi.max(0)
        pusat = np.rint((lo + hi) / 2)
        data = tiles_glb.tulis(
            {
                "POSITION": (posisi - pusat).astype("<f4"),
                "TEXCOORD_0": np.rint(np.clip(np.concatenate(uv), 0, 1) * 65535).astype("<u2"),
                "COLOR_0": np.rint(np.concatenate(warna)).astype(np.uint8),
            },
            tri,
            pusat,
            {"name": "jalan"},
        )
        nama = f"{b}-{k}.glb"
        (FOLDER / nama).write_bytes(data)
        byte += len(data)
        segitiga += len(tri)
        c, h = (lo + hi) / 2, (hi - lo) / 2 + [0, 1, 0]
        kotak = {"box": [float(v) for v in (c[0], -c[2], c[1], h[0], 0, 0, 0, h[2], 0, 0, 0, h[1])]}
        anak.append(
            {
                "boundingVolume": kotak,
                "geometricError": GALAT_M,
                "children": [
                    {"boundingVolume": kotak, "geometricError": 0, "content": {"uri": nama}}
                ],
                "_kotak": (lo, hi),
            }
        )
    lo = np.min([a["_kotak"][0] for a in anak], 0)
    hi = np.max([a.pop("_kotak")[1] for a in anak], 0)
    c, h = (lo + hi) / 2, (hi - lo) / 2
    tileset = {
        "asset": {
            "version": "1.1",
            "extras": {"sumber": ["overture-transportation", "osm"], "lisensi": "ODbL-1.0"},
        },
        "geometricError": 4000,
        "root": {
            "refine": "ADD",
            "geometricError": 4000,
            "boundingVolume": {
                "box": [float(v) for v in (c[0], -c[2], c[1], h[0], 0, 0, 0, h[2], 0, 0, 0, h[1])]
            },
            "children": anak,
        },
    }
    (FOLDER / "tileset.json").write_text(json.dumps(tileset), encoding="utf-8")
    laporan = {
        "panjang_km": round(panjang / 1000),
        "petak": len(anak),
        "segitiga": segitiga,
        "byte": byte,
    }
    (KELUARAN / "jalan.json").write_text(json.dumps(laporan, indent=2) + "\n", encoding="utf-8")
    print(laporan)


if __name__ == "__main__":
    main()
