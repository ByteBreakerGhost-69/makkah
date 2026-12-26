"""Penyusun mesh: kumpulan muka bertanda bahan dan UV meter, lalu menjadi objek Blender.

Koordinat di sini mengikuti Blender: x timur, y utara, z atas.
"""

import math

import bpy
import numpy as np

BAHAN = {
    # nama: (warna linear, kekasaran, logam). Engine mengganti semuanya dengan bahan TSL bernama sama.
    "marmer": ((0.78, 0.77, 0.74), 0.35, 0),
    "marmer-abu": ((0.52, 0.50, 0.47), 0.45, 0),
    "batu-krem": ((0.62, 0.53, 0.41), 0.75, 0),
    "batu-tua": ((0.40, 0.33, 0.26), 0.8, 0),
    "plester": ((0.74, 0.71, 0.66), 0.85, 0),
    "emas": ((0.86, 0.62, 0.24), 0.25, 1),
    "pintu": ((0.86, 0.62, 0.24), 0.3, 1),
    "batu-hajar": ((0.02, 0.014, 0.012), 0.25, 0),
    "perak": ((0.72, 0.72, 0.70), 0.3, 1),
    "perunggu": ((0.10, 0.075, 0.05), 0.5, 0),
    "gelap": ((0.03, 0.028, 0.026), 0.9, 0),
    "kaca": ((0.05, 0.07, 0.075), 0.1, 0),
    "batu-hitam": ((0.012, 0.012, 0.013), 0.8, 0),
    "kiswah": ((0.012, 0.012, 0.013), 0.8, 0),
    "lampu": ((1.0, 0.93, 0.80), 1, 0),
    "lampu-hijau": ((0.2, 1.0, 0.45), 1, 0),
    "karpet": ((0.25, 0.03, 0.035), 1, 0),
    "beton": ((0.62, 0.60, 0.56), 0.8, 0),
    "kain": ((0.82, 0.81, 0.79), 0.9, 0),
    "lantai-beton": ((0.46, 0.44, 0.41), 0.85, 0),
    "lantai-granit": ((0.36, 0.28, 0.21), 0.9, 0),
    "hotel": ((0.60, 0.52, 0.42), 0.7, 0),
    "jam": ((0.8, 0.82, 0.78), 0.4, 0),
    "lantai": ((0.80, 0.79, 0.77), 0.3, 0),
    "lantai-mataf": ((0.82, 0.81, 0.79), 0.25, 0),
}


def bahan(nama: str) -> bpy.types.Material:
    ada = bpy.data.materials.get(nama)
    if ada:
        return ada
    warna, kasar, logam = BAHAN[nama]
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*warna, 1)
    p.inputs["Roughness"].default_value = kasar
    p.inputs["Metallic"].default_value = logam
    return m


class Susunan:
    """Mengumpulkan muka. Tiap muka punya simpul sendiri kecuali dibuat lewat `kulit`."""

    def __init__(self) -> None:
        self.titik: list = []
        self.muka: list = []
        self.uv: list = []
        self.bahan: list = []
        self.halus: list = []

    def _tambah(self, titik) -> int:
        awal = len(self.titik)
        self.titik.extend(tuple(map(float, t)) for t in titik)
        return awal

    def poligon(self, titik, nama: str, uv=None) -> None:
        """Satu muka datar, berlawanan jarum jam dilihat dari luar."""
        awal = self._tambah(titik)
        n = len(titik)
        self.muka.append(tuple(range(awal, awal + n)))
        self.uv.append([tuple(u) for u in uv] if uv is not None else self._uv_kotak(titik))
        self.bahan.append(nama)
        self.halus.append(False)

    @staticmethod
    def _uv_kotak(titik):
        p = np.asarray(titik, float)
        n = np.zeros(3)
        for a, b in zip(p, np.roll(p, -1, 0), strict=True):
            n += np.cross(a - p[0], b - p[0])
        n /= np.linalg.norm(n) + 1e-12
        if abs(n[2]) > 0.7:
            return [(x, y) for x, y, _ in p]
        t = np.array([-n[1], n[0], 0])
        t /= np.linalg.norm(t) + 1e-12
        return [(float(q @ t), float(q[2])) for q in p]

    def kulit(self, baris, nama: str, *, tutup_u=False, halus=True, uv=None) -> None:
        """Permukaan dari kisi titik (m, n, 3), menghadap keluar bila u ke kanan dan v ke atas."""
        k = np.asarray(baris, float)
        m, n = k.shape[:2]
        awal = self._tambah(k.reshape(-1, 3))
        if uv is None:
            du = np.linalg.norm(np.diff(k, axis=1), axis=2).max(axis=0) if n > 1 else np.zeros(0)
            u = np.concatenate([[0], np.cumsum(du)])
            dv = np.linalg.norm(np.diff(k, axis=0), axis=2).max(axis=1) if m > 1 else np.zeros(0)
            v = np.concatenate([[0], np.cumsum(dv)])
        else:
            u, v = uv
        tepi_u = float(np.linalg.norm(k[:, 0] - k[:, -1], axis=1).max()) if tutup_u else 0
        for i in range(m - 1):
            for j in range(n if tutup_u else n - 1):
                jj = (j + 1) % n
                f = (
                    awal + i * n + j,
                    awal + i * n + jj,
                    awal + (i + 1) * n + jj,
                    awal + (i + 1) * n + j,
                )
                uj = u[j + 1] if j + 1 < n else u[-1] + tepi_u
                t = [(u[j], v[i]), (uj, v[i]), (uj, v[i + 1]), (u[j], v[i + 1])]
                # Kutub kubah: sisi yang menyusut menjadi titik dibuang.
                p = [self.titik[a] for a in f]
                pakai = [q for q in range(4) if math.dist(p[q], p[(q + 1) % 4]) > 1e-6]
                if len(pakai) < 3:
                    continue
                self.muka.append(tuple(f[q] for q in pakai))
                self.uv.append([t[q] for q in pakai])
                self.bahan.append(nama)
                self.halus.append(halus)

    def kotak(self, x0, y0, z0, x1, y1, z1, nama: str, *, bawah=True, atas=True) -> None:
        a = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for (px, py), (qx, qy) in zip(a, a[1:] + a[:1], strict=True):
            self.poligon([(px, py, z0), (qx, qy, z0), (qx, qy, z1), (px, py, z1)], nama)
        if atas:
            self.poligon([(x, y, z1) for x, y in a], nama)
        if bawah:
            self.poligon([(x, y, z0) for x, y in reversed(a)], nama)

    def putar(self, profil, sisi: int, nama: str, *, pusat=(0, 0), halus=True, putaran=0.0) -> None:
        """Benda putar dari profil (jari, z) bawah ke atas."""
        s = np.linspace(0, 2 * math.pi, sisi, endpoint=False) + putaran
        kisi = [
            [(pusat[0] + r * math.cos(a), pusat[1] + r * math.sin(a), z) for a in s]
            for r, z in profil
        ]
        self.kulit(kisi, nama, tutup_u=True, halus=halus)

    def gabung(self, lain: "Susunan", geser=(0, 0, 0), putar_z=0.0, skala=(1, 1, 1)) -> None:
        c, s = math.cos(putar_z), math.sin(putar_z)
        awal = len(self.titik)
        for x, y, z in lain.titik:
            x, y, z = x * skala[0], y * skala[1], z * skala[2]
            self.titik.append((x * c - y * s + geser[0], x * s + y * c + geser[1], z + geser[2]))
        self.muka.extend(tuple(awal + i for i in f) for f in lain.muka)
        self.uv.extend(
            [[(u * max(skala[0], skala[1]), v * skala[2]) for u, v in t] for t in lain.uv]
        )
        self.bahan.extend(lain.bahan)
        self.halus.extend(lain.halus)

    @property
    def segitiga(self) -> int:
        return sum(len(f) - 2 for f in self.muka)

    def objek(self, nama: str, induk=None) -> bpy.types.Object:
        mesh = bpy.data.meshes.new(nama)
        mesh.from_pydata(self.titik, [], self.muka)
        daftar = sorted(set(self.bahan))
        for b in daftar:
            mesh.materials.append(bahan(b))
        nomor = {b: i for i, b in enumerate(daftar)}
        mesh.polygons.foreach_set("material_index", [nomor[b] for b in self.bahan])
        mesh.polygons.foreach_set("use_smooth", self.halus)
        lapis = mesh.uv_layers.new(name="UVMap")
        lapis.data.foreach_set("uv", [k for t in self.uv for p in t for k in p])
        mesh.update()
        o = bpy.data.objects.new(nama, mesh)
        (induk or bpy.context.scene.collection).objects.link(o)
        return o
