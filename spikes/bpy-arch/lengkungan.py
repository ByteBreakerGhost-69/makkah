"""Spike PRD-02 asumsi 3: satu modul lengkungan runcing, parametrik, dengan boolean.

Ukuran di sini hanya parameter uji, bukan ukuran Masjidil Haram.
Jalankan: blender --background --factory-startup --python lengkungan.py -- <folder keluaran>
"""

import hashlib
import json
import math
import sys
import time
from dataclasses import asdict, dataclass
from pathlib import Path

import bmesh
import bpy


@dataclass(frozen=True)
class Lengkungan:
    lebar_modul: float = 4.0
    tinggi_modul: float = 6.0
    tebal: float = 0.8
    bukaan: float = 2.8
    tinggi_pangkal: float = 3.0  # lantai sampai awal lengkung
    runcing: float = 0.65  # jari-jari busur dibagi lebar bukaan; 0,5 = setengah lingkaran
    lis: float = 0.18  # lebar bingkai
    lis_menonjol: float = 0.06
    ruas: int = 16  # ruas per sisi busur


def profil(p: Lengkungan, lebar_ekstra: float, dasar: float) -> list[tuple[float, float]]:
    """Garis bukaan (x, z) berlawanan jarum jam. `lebar_ekstra` menggeser garis keluar."""
    r = p.runcing * p.bukaan
    pusat = r - p.bukaan / 2  # pusat busur kanan ada di x = -pusat
    jari = r + lebar_ekstra
    puncak = math.acos(pusat / jari)
    kanan = [
        (-pusat + jari * math.cos(puncak * i / p.ruas), p.tinggi_pangkal + jari * math.sin(puncak * i / p.ruas))
        for i in range(p.ruas + 1)
    ]
    kiri = [(-x, z) for x, z in reversed(kanan[:-1])]
    setengah = p.bukaan / 2 + lebar_ekstra
    return [(setengah, dasar), *kanan, *kiri, (-setengah, dasar)]


def prisma(nama: str, garis: list[tuple[float, float]], tebal: float) -> bpy.types.Object:
    bm = bmesh.new()
    muka = bm.faces.new([bm.verts.new((x, -tebal / 2, z)) for x, z in garis])
    hasil = bmesh.ops.extrude_face_region(bm, geom=[muka])
    simpul = [g for g in hasil["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=simpul, vec=(0, tebal, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(nama)
    bm.to_mesh(mesh)
    bm.free()
    objek = bpy.data.objects.new(nama, mesh)
    bpy.context.collection.objects.link(objek)
    return objek


def boolean(objek: bpy.types.Object, alat: bpy.types.Object, operasi: str) -> None:
    pengubah = objek.modifiers.new("bool", "BOOLEAN")
    pengubah.operation, pengubah.solver, pengubah.object = operasi, "EXACT", alat
    bpy.context.view_layer.objects.active = objek
    bpy.ops.object.modifier_apply(modifier=pengubah.name)
    bpy.data.objects.remove(alat)


def urutkan(mesh: bpy.types.Mesh) -> None:
    """Urutan muka dari boolean EXACT berubah tiap kali jalan. Susun ulang supaya GLB identik."""
    titik = [tuple(round(k, 5) + 0.0 for k in v.co) for v in mesh.vertices]
    urutan = sorted(range(len(titik)), key=titik.__getitem__)
    baru = {lama: i for i, lama in enumerate(urutan)}
    muka = []
    for poligon in mesh.polygons:
        idx = [baru[v] for v in poligon.vertices]
        awal = idx.index(min(idx))
        muka.append(tuple(idx[awal:] + idx[:awal]))
    mesh.clear_geometry()
    mesh.from_pydata([titik[i] for i in urutan], [], sorted(muka))


def bangun(p: Lengkungan) -> bpy.types.Object:
    w, h = p.lebar_modul / 2, p.tinggi_modul
    dinding = prisma("lengkungan", [(w, 0), (w, h), (-w, h), (-w, 0)], p.tebal)
    boolean(dinding, prisma("lis", profil(p, p.lis, 0), p.tebal + 2 * p.lis_menonjol), "UNION")
    boolean(dinding, prisma("bukaan", profil(p, 0, -1), p.tebal * 3), "DIFFERENCE")

    bm = bmesh.new()
    bm.from_mesh(dinding.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    # Gabungkan muka sebidang supaya hasilnya tidak bergantung pada potongan boolean.
    bmesh.ops.dissolve_limit(
        bm, angle_limit=math.radians(0.1), verts=bm.verts, edges=bm.edges, use_dissolve_boundaries=False
    )
    bm.to_mesh(dinding.data)
    bm.free()
    urutkan(dinding.data)

    bm = bmesh.new()
    bm.from_mesh(dinding.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv = bm.loops.layers.uv.new("UVMap")  # proyeksi kotak, skala meter
    for muka in bm.faces:
        n = [abs(k) for k in muka.normal]
        a, b = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[n.index(max(n))]
        for sudut in muka.loops:
            sudut[uv].uv = (sudut.vert.co[a], sudut.vert.co[b])
    bm.to_mesh(dinding.data)
    bm.free()

    bahan = bpy.data.materials.new("batu-uji")
    bahan.use_nodes = True
    bsdf = next(n for n in bahan.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.72, 0.66, 0.56, 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    dinding.data.materials.append(bahan)
    return dinding


def periksa(objek: bpy.types.Object) -> dict:
    bm = bmesh.new()
    bm.from_mesh(objek.data)
    hasil = {
        "segitiga": len(bm.faces),
        "tepi_non_manifold": sum(not e.is_manifold for e in bm.edges),
        "muka_tanpa_luas": sum(f.calc_area() < 1e-8 for f in bm.faces),
        "volume_m3": round(bm.calc_volume(signed=True), 4),  # negatif berarti normal terbalik
        "dimensi_m": [round(d, 4) for d in objek.dimensions],
    }
    bm.free()
    return hasil


def ekspor(berkas: Path) -> str:
    bpy.ops.export_scene.gltf(filepath=str(berkas), export_format="GLB", export_yup=True)
    return hashlib.sha256(berkas.read_bytes()).hexdigest()


def kosongkan() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def potret(berkas: Path) -> None:
    from mathutils import Vector

    scene = bpy.context.scene
    kamera = bpy.data.objects.new("kamera", bpy.data.cameras.new("kamera"))
    kamera.location = (5.5, -9, 4.2)
    kamera.rotation_euler = (Vector((0, 0, 3)) - kamera.location).to_track_quat("-Z", "Y").to_euler()
    lampu = bpy.data.objects.new("matahari", bpy.data.lights.new("matahari", "SUN"))
    lampu.data.energy, lampu.rotation_euler = 3, (0.9, 0.1, 0.35)
    for objek in (kamera, lampu):
        scene.collection.objects.link(objek)
    scene.camera = kamera
    scene.world = bpy.data.worlds.new("dunia")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.25, 0.28, 0.32, 1)
    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising = 24, False
    scene.render.resolution_x, scene.render.resolution_y = 720, 720
    scene.render.filepath = str(berkas)
    bpy.ops.render.render(write_still=True)


def main() -> None:
    keluaran = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    keluaran.mkdir(parents=True, exist_ok=True)
    varian = {
        "dasar": Lengkungan(),
        "setengah-lingkaran": Lengkungan(runcing=0.5),
        "pendek": Lengkungan(tinggi_modul=4.2, tinggi_pangkal=1.5),
        "tinggi": Lengkungan(tinggi_modul=12, tinggi_pangkal=9),
        "lod1": Lengkungan(ruas=4),
    }
    laporan = {}
    for nama, p in varian.items():
        hash_ekspor = []
        for _ in range(4):  # empat kali dari nol: hasilnya harus identik
            kosongkan()
            mulai = time.perf_counter()
            objek = bangun(p)
            detik = time.perf_counter() - mulai
            hash_ekspor.append(ekspor(keluaran / f"{nama}.glb"))
        laporan[nama] = {
            **periksa(objek),
            "bangun_ms": round(detik * 1000, 1),
            "glb_byte": (keluaran / f"{nama}.glb").stat().st_size,
            "deterministik": len(set(hash_ekspor)) == 1,
            "parameter": asdict(p),
        }
        if nama == "dasar":
            potret(keluaran / "lengkungan.png")
    laporan["opsi_ekspor"] = sorted(
        p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties
        if any(s in p.identifier for s in ("instanc", "meshopt", "draco", "extras"))
    )
    (keluaran / "laporan.json").write_text(json.dumps(laporan, indent=2), encoding="utf-8")


main()
