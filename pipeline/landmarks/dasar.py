"""Yang dipakai bersama semua skrip landmark di dalam Blender."""

import json
import math
import sys
from pathlib import Path

import bpy

PIPA = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PIPA))

from kit.mesh import Susunan  # noqa: E402

DENAH = json.loads((PIPA / "out" / "denah.json").read_text(encoding="utf-8"))
KELUAR = PIPA / "out" / "landmark"


def bersihkan() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


class Instans:
    """Banyak salinan satu bentuk: satu mesh, banyak penempatan, satu draw call per bahan."""

    def __init__(self, nama: str, bentuk: Susunan) -> None:
        self.nama = nama
        self.bentuk = bentuk
        self.tempat: list = []

    def taruh(self, x, y, z, putar=0.0, skala=(1, 1, 1)) -> None:
        self.tempat.append((x, y, z, putar, skala))

    def wujudkan(self) -> int:
        if not self.tempat:
            return 0
        induk = bpy.data.objects.new(self.nama, None)
        bpy.context.scene.collection.objects.link(induk)
        pola = self.bentuk.objek(self.nama + "-pola")
        for i, (x, y, z, putar, skala) in enumerate(self.tempat):
            o = pola if i == 0 else bpy.data.objects.new(f"{self.nama}-{i:04}", pola.data)
            if i:
                bpy.context.scene.collection.objects.link(o)
            o.parent = induk
            o.location = (x, y, z)
            o.rotation_euler = (0, 0, putar)
            o.scale = skala
        return self.bentuk.segitiga * len(self.tempat)


def ruas(garis, *, tutup=True):
    """Ruas garis sebagai (x, y, arah, panjang), dari titik awal ke titik berikutnya."""
    n = len(garis)
    for i in range(n if tutup else n - 1):
        (ax, ay), (bx, by) = garis[i], garis[(i + 1) % n]
        panjang = math.hypot(bx - ax, by - ay)
        if panjang > 1e-6:
            yield ax, ay, math.atan2(by - ay, bx - ax), panjang


def sepanjang(garis, lebar: float, *, tutup=True, minimal=0.45):
    """Membagi garis menjadi modul selebar kira-kira `lebar`.

    Menghasilkan (x, y, arah, lebar_nyata) di tengah tiap modul. Muka depan modul (y negatif)
    menghadap ke kanan arah jalan, jadi garis berlawanan jarum jam menghadap ke luar.
    """
    for ax, ay, arah, panjang in ruas(garis, tutup=tutup):
        n = max(1, round(panjang / lebar))
        w = panjang / n
        if w < lebar * minimal:
            continue
        for k in range(n):
            t = (k + 0.5) * w
            yield ax + t * math.cos(arah), ay + t * math.sin(arah), arah, w


def dinding(s: Susunan, garis, z0: float, z1: float, bahan: str, *, tutup=True, geser_u=True) -> None:
    """Dinding polos menghadap ke kanan arah garis, dengan u menerus sepanjang garis."""
    u = 0.0
    n = len(garis)
    for i in range(n if tutup else n - 1):
        (ax, ay), (bx, by) = garis[i], garis[(i + 1) % n]
        p = math.hypot(bx - ax, by - ay)
        if p < 1e-6:
            continue
        s.poligon(
            [(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)],
            bahan,
            [(u, z0), (u + p, z0), (u + p, z1), (u, z1)],
        )
        u = u + p if geser_u else 0.0


def pelat(s: Susunan, bentuk: dict, z: float, bahan: str, *, turun=False) -> None:
    """Bidang datar dari poligon berlubang, dibagi segitiga oleh Blender."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon

    cincin = [bentuk["luar"], *bentuk["dalam"]]
    rata = [p for c in cincin for p in c]
    for a, b, c in tessellate_polygon([[Vector((x, y, 0)) for x, y in r] for r in cincin]):
        (ax, ay), (bx, by), (cx, cy) = rata[a], rata[b], rata[c]
        luas = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if abs(luas) < 1e-9:
            continue
        t = [(ax, ay, z), (bx, by, z), (cx, cy, z)]
        s.poligon(t if (luas > 0) != turun else t[::-1], bahan, None)


def di_dalam(p, garis) -> bool:
    x, y = p
    hasil = False
    for (ax, ay), (bx, by) in zip(garis, garis[1:] + garis[:1], strict=True):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hasil = not hasil
    return hasil


def mundur(garis, jarak: float):
    """Menggeser poligon berlawanan jarum jam ke dalam. Cukup untuk parapet tipis."""
    n = len(garis)
    hasil = []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = garis[i - 1], garis[i], garis[(i + 1) % n]
        d1, d2 = math.hypot(bx - ax, by - ay) or 1, math.hypot(cx - bx, cy - by) or 1
        n1, n2 = (-(by - ay) / d1, (bx - ax) / d1), (-(cy - by) / d2, (cx - bx) / d2)
        mx, my = n1[0] + n2[0], n1[1] + n2[1]
        k = mx * mx + my * my
        s = min(2 / k, 3) if k > 1e-6 else 1
        hasil.append((bx + mx * s * jarak, by + my * s * jarak))
    return hasil


def ekspor(nama: str) -> dict:
    """Menulis adegan ini menjadi GLB. Instans memakai EXT_mesh_gpu_instancing."""
    KELUAR.mkdir(parents=True, exist_ok=True)
    tujuan = KELUAR / f"{nama}.glb"
    pilihan = {
        "filepath": str(tujuan),
        "export_format": "GLB",
        "export_yup": True,
        "export_apply": False,
        "export_gpu_instances": True,
        "export_animations": False,
        "export_skins": False,
        "export_morph": False,
        "export_materials": "EXPORT",
        "export_attributes": False,
    }
    dikenal = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    bpy.ops.export_scene.gltf(**{k: v for k, v in pilihan.items() if k in dikenal})
    segitiga = 0
    kotak = [math.inf] * 3 + [-math.inf] * 3
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        segitiga += sum(len(p.vertices) - 2 for p in o.data.polygons)
        for sudut in o.bound_box:
            v = o.matrix_world @ __import__("mathutils").Vector(sudut)
            for k in range(3):
                kotak[k] = min(kotak[k], v[k])
                kotak[k + 3] = max(kotak[k + 3], v[k])
    # Kotak di koordinat dunia: x timur, y atas, z selatan.
    dunia = [kotak[0], kotak[2], -kotak[4], kotak[3], kotak[5], -kotak[1]]
    hasil = {"nama": nama, "segitiga": segitiga, "byte": tujuan.stat().st_size, "kotak": dunia}
    print("LANDMARK", json.dumps(hasil), flush=True)
    return hasil
