"""Figur jamaah untuk Mataf, tiga tingkat rincian per figur. Tanpa wajah, sesuai docs/adab.md.

blender --background --factory-startup --python-exit-code 1 --python crowd/jamaah.py

Warna simpul: rgb pengali, alfa 0 = kain (warnanya dari mesin), 0,5 = kulit, 1 = tetap.
UV: u = seberapa jauh ikut melangkah (0,5 diam, 0 kaki kiri, 1 kaki kanan), v = seberapa terangkat.
Figur menghadap +y, berdiri di z = 0.
"""

import itertools
import math
import sys
from pathlib import Path

import bpy

KELUAR = Path(__file__).resolve().parent.parent / "out" / "aset"
KAIN, KULIT, TETAP = 0.0, 0.5, 1.0


class Figur:
    def __init__(self) -> None:
        self.titik, self.muka, self.warna, self.uv = [], [], [], []

    def simpul(self, p, warna, kode, ayun=0.0, angkat=0.0) -> int:
        self.titik.append(p)
        self.warna.append((*warna, kode))
        self.uv.append((0.5 + 0.5 * ayun, angkat))
        return len(self.titik) - 1

    def kulit(self, cincin, sisi: int, rupa, *, tutup=(True, True), lipat=0.0, banyak=5) -> None:
        """Menyambung elips (z, cx, cy, rx, ry). `rupa(sudut, z, i)` memberi (warna, kode, ayun, angkat)."""
        baris = []
        for i, (z, cx, cy, rx, ry) in enumerate(cincin):
            b = []
            for j in range(sisi):
                a = 2 * math.pi * j / sisi
                g = 1 + lipat * math.cos(banyak * a + i * 0.6) * (sisi >= 12)
                p = (cx + rx * g * math.cos(a), cy + ry * g * math.sin(a), z)
                b.append(self.simpul(p, *rupa(a, z, i)))
            baris.append(b)
        for b, c in itertools.pairwise(baris):
            for j in range(sisi):
                k = (j + 1) % sisi
                self.muka.append((b[j], b[k], c[k], c[j]))
        if tutup[0]:
            self.muka.append(tuple(reversed(baris[0])))
        if tutup[1]:
            self.muka.append(tuple(baris[-1]))

    def batang(self, garis, jari, sisi: int, warna, kode, ayun=(0.0, 0.0), angkat=0.0) -> None:
        """Tabung menyusuri titik-titik, misalnya lengan atau rangka kursi."""
        n = len(garis)
        baris = []
        for i, p in enumerate(garis):
            a, b = garis[max(i - 1, 0)], garis[min(i + 1, n - 1)]
            d = [b[k] - a[k] for k in range(3)]
            l = math.sqrt(sum(v * v for v in d)) or 1
            d = [v / l for v in d]
            acu = (1, 0, 0) if abs(d[0]) < 0.9 else (0, 1, 0)
            u = (
                d[1] * acu[2] - d[2] * acu[1],
                d[2] * acu[0] - d[0] * acu[2],
                d[0] * acu[1] - d[1] * acu[0],
            )
            l = math.sqrt(sum(v * v for v in u))
            u = [v / l for v in u]
            w = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
            r = jari[i] if isinstance(jari, (list, tuple)) else jari
            t = i / max(n - 1, 1)
            baris.append(
                [
                    self.simpul(
                        tuple(p[k] + r * (math.cos(s) * u[k] + math.sin(s) * w[k]) for k in range(3)),
                        warna, kode, ayun[0] + (ayun[1] - ayun[0]) * t, angkat,
                    )
                    for s in (2 * math.pi * j / sisi for j in range(sisi))
                ]
            )  # fmt: skip
        for b, c in itertools.pairwise(baris):
            for j in range(sisi):
                k = (j + 1) % sisi
                self.muka.append((b[j], b[k], c[k], c[j]))
        self.muka.append(tuple(reversed(baris[0])))
        self.muka.append(tuple(baris[-1]))

    def gabung(self, lain: "Figur", geser=(0, 0, 0), *, diam=False) -> None:
        n = len(self.titik)
        self.titik += [tuple(p[k] + geser[k] for k in range(3)) for p in lain.titik]
        self.muka += [tuple(n + i for i in f) for f in lain.muka]
        self.warna += lain.warna
        self.uv += [(0.5, 0.0)] * len(lain.uv) if diam else lain.uv

    def objek(self, nama: str) -> None:
        mesh = bpy.data.meshes.new(nama)
        mesh.from_pydata(self.titik, [], self.muka)
        mesh.polygons.foreach_set("use_smooth", [len(f) == 4 for f in self.muka])
        w = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        w.data.foreach_set("color", [v for c in self.warna for v in c])
        uv = mesh.uv_layers.new(name="UVMap")
        for l in mesh.loops:
            uv.data[l.index].uv = self.uv[l.vertex_index]
        m = bpy.data.materials.get("jamaah") or bpy.data.materials.new("jamaah")
        mesh.materials.append(m)
        mesh.update()
        o = bpy.data.objects.new(nama, mesh)
        bpy.context.scene.collection.objects.link(o)


PUTIH = (1, 1, 1)
RAMBUT = (0.03, 0.022, 0.018)


def jarang(cincin, rinci: int):
    """Tingkat rendah memakai lebih sedikit cincin, ujungnya selalu ikut."""
    if rinci == 0 or len(cincin) <= 3:
        return cincin
    langkah = 2 if rinci == 1 else 3
    return [c for i, c in enumerate(cincin) if i % langkah == 0 or i == len(cincin) - 1]


SISI = (16, 9, 5)


def kepala(f: Figur, z: float, cy: float, rinci: int, *, rambut=True) -> None:
    """Kepala polos: tidak ada mata, hidung, atau mulut."""
    c = [
        (z - 0.12, 0, cy, 0.05, 0.055),
        (z - 0.085, 0, cy + 0.008, 0.068, 0.078),
        (z - 0.02, 0, cy + 0.004, 0.08, 0.098),
        (z + 0.05, 0, cy, 0.079, 0.1),
        (z + 0.1, 0, cy - 0.004, 0.058, 0.074),
        (z + 0.122, 0, cy - 0.006, 0.02, 0.026),
    ]

    def rupa(a, zz, _):
        belakang = math.sin(a) < 0.15
        if rambut and (zz > z + 0.055 or (belakang and zz > z - 0.05)):
            return RAMBUT, TETAP, 0, 0
        return PUTIH, KULIT, 0, 0

    f.kulit(jarang(c, rinci), max(5, SISI[rinci] - 5), rupa)


def kaki(f: Figur, rinci: int, tinggi=0.42, x=0.095) -> None:
    n = (7, 5, 3)[rinci]
    for s in (-1, 1):
        f.batang(
            [(s * x, 0, 0.03), (s * x, -0.01, 0.2), (s * x, 0, tinggi)],
            [0.036, 0.042, 0.055],
            n,
            PUTIH,
            KULIT,
            (s * 1.0, s * 0.62),
            1.0,
        )
        if rinci < 2:
            f.batang(
                [(s * x, -0.08, 0.025), (s * x, 0.15, 0.022)],
                [0.04, 0.042],
                max(4, n - 1),
                (0.24, 0.16, 0.1),
                TETAP,
                (s * 1.0, s * 1.0),
                1.0,
            )


def pria(rinci: int, *, bahu_terbuka=True, bungkuk=0.0) -> Figur:
    """Pria berihram: kain bawah dan kain atas putih tanpa jahitan, kepala terbuka."""
    f = Figur()
    kaki(f, rinci)
    y = lambda z: bungkuk * max(0, z - 0.95) ** 1.4

    def bawah(a, z, _):
        # Tepi kain ikut kaki di sisinya masing-masing, makin ke atas makin diam.
        return PUTIH, KAIN, math.cos(a) * max(0, (0.98 - z) / 0.8) * 0.62, 0

    izar = [
        (0.24, 0, 0, 0.185, 0.165), (0.42, 0, 0, 0.183, 0.158), (0.6, 0, 0, 0.18, 0.15),
        (0.78, 0, 0, 0.178, 0.146), (0.93, 0, 0, 0.172, 0.138), (1.02, 0, 0, 0.158, 0.122),
    ]  # fmt: skip
    f.kulit(jarang(izar, rinci), SISI[rinci], bawah, tutup=(False, True), lipat=0.05)

    def badan(a, z, _):
        kanan = math.cos(a) > 0.1
        if bahu_terbuka and kanan and z > 1.18 + 0.18 * (1 - math.cos(a)):
            return PUTIH, KULIT, 0, 0
        return (0.97, 0.97, 0.97), KAIN, 0, 0

    rida = [
        (0.96, 0, y(0.96), 0.176, 0.142), (1.08, 0, y(1.08), 0.178, 0.14), (1.2, 0, y(1.2), 0.19, 0.142),
        (1.31, 0, y(1.31), 0.204, 0.138), (1.39, 0, y(1.39), 0.196, 0.118), (1.45, 0, y(1.45), 0.13, 0.09),
        (1.5, 0, y(1.5), 0.06, 0.062),
    ]  # fmt: skip
    f.kulit(jarang(rida, rinci), SISI[rinci], badan, lipat=0.035, banyak=6)
    n = (7, 5, 3)[rinci]
    t = y(1.38)
    # Lengan kanan bebas mengayun, lengan kiri memegang kain di depan dada.
    f.batang(
        [(0.2, t, 1.37), (0.245, t - 0.02, 1.12), (0.25, t + 0.05, 0.87)],
        [0.05, 0.042, 0.034],
        n,
        PUTIH,
        KULIT if bahu_terbuka else KAIN,
        (0, -0.55),
    )
    f.batang(
        [(-0.2, t, 1.37), (-0.25, t + 0.02, 1.14), (-0.1, t + 0.17, 1.13)],
        [0.06, 0.056, 0.042],
        n,
        (0.98, 0.98, 0.98),
        KAIN,
    )
    kepala(f, 1.62, y(1.6) + 0.01, rinci)
    return f


def wanita(rinci: int, *, panjang=1.02, lebar=1.0) -> Figur:
    """Wanita berabaya longgar sampai mata kaki dengan kerudung panjang menutup dada."""
    f = Figur()
    if rinci < 2:
        for s in (-1, 1):
            f.batang(
                [(s * 0.09, -0.05, 0.03), (s * 0.09, 0.14, 0.028)],
                0.042,
                5 - rinci,
                (0.06, 0.055, 0.05),
                TETAP,
                (s, s),
                1.0,
            )

    def kain(a, z, _):
        return PUTIH, KAIN, math.cos(a) * max(0, (0.95 - z) / 0.9) * 0.6, 0

    abaya = [
        (0.05, 0, 0, 0.255, 0.225), (0.25, 0, 0, 0.235, 0.2), (0.5, 0, 0, 0.212, 0.178), (0.75, 0, 0, 0.195, 0.16),
        (0.98, 0, 0, 0.18, 0.145), (1.2, 0, 0, 0.182, 0.14), (1.31, 0, 0, 0.17, 0.125),
    ]  # fmt: skip
    abaya = [(z, x, yy, rx * lebar, ry * lebar) for z, x, yy, rx, ry in abaya]
    f.kulit(jarang(abaya, rinci), SISI[rinci], kain, tutup=(False, False), lipat=0.05, banyak=6)
    n = (7, 5, 3)[rinci]
    for s in (-1, 1):
        f.batang(
            [(s * 0.17, 0, 1.28), (s * 0.235, 0.0, 1.05), (s * 0.13, 0.17, 0.98)],
            [0.062, 0.064, 0.05],
            n,
            PUTIH,
            KAIN,
            (0, -s * 0.12),
        )
        if rinci == 0:
            f.batang(
                [(s * 0.13, 0.17, 0.98), (s * 0.06, 0.2, 0.985)], [0.026, 0.022], 5, PUTIH, KULIT
            )

    def tudung(a, z, _):
        # Bukaan muka polos tanpa rincian.
        if 1.5 < z < 1.61 and math.sin(a) > 0.72:
            return PUTIH, KULIT, 0, 0
        return (0.86, 0.86, 0.86), KAIN, 0, 0

    khimar = [
        (panjang, 0, 0.0, 0.232, 0.19), (1.16, 0, 0, 0.222, 0.178), (1.28, 0, 0, 0.2, 0.152), (1.38, 0, 0, 0.142, 0.118),
        (1.45, 0, 0.004, 0.096, 0.1), (1.52, 0, 0.006, 0.094, 0.11), (1.59, 0, 0.004, 0.095, 0.112), (1.655, 0, 0, 0.078, 0.092),
        (1.69, 0, -0.004, 0.03, 0.036),
    ]  # fmt: skip
    f.kulit(jarang(khimar, rinci), SISI[rinci], tudung, tutup=(False, True), lipat=0.03, banyak=5)
    return f


def kursi_roda(rinci: int) -> Figur:
    """Jamaah di kursi roda dan pendorongnya."""
    f = Figur()
    logam = (0.09, 0.09, 0.1)
    n = (18, 10, 6)[rinci]
    for s in (-1, 1):
        for jari, y, z, tebal in ((0.29, 0.0, 0.29, 0.018), (0.09, 0.42, 0.09, 0.018)):
            f.batang(
                [(s * 0.29 - tebal, y, z), (s * 0.29 + tebal, y, z)],
                jari,
                n if jari > 0.2 else max(5, n // 2),
                logam,
                TETAP,
            )
    f.batang([(0, -0.02, 0.44), (0, 0.4, 0.44)], 0.2, 4, (0.05, 0.07, 0.12), TETAP)
    f.batang([(0, -0.1, 0.5), (0, -0.16, 0.92)], 0.19, 4, (0.05, 0.07, 0.12), TETAP)
    if rinci < 2:
        for s in (-1, 1):
            f.batang([(s * 0.2, -0.14, 0.86), (s * 0.2, -0.34, 0.92)], 0.016, 4, logam, TETAP)
    kain = lambda *_: (PUTIH, KAIN, 0, 0)
    duduk = [
        (0.5, 0, 0.06, 0.19, 0.17), (0.7, 0, 0.02, 0.18, 0.14), (0.88, 0, 0.0, 0.195, 0.135),
        (0.98, 0, 0.0, 0.17, 0.11), (1.05, 0, 0.01, 0.06, 0.06),
    ]  # fmt: skip
    f.kulit(jarang(duduk, rinci), SISI[rinci], kain, lipat=0.03)
    f.batang(
        [(0, 0.08, 0.55), (0, 0.42, 0.55), (0, 0.5, 0.18)],
        [0.16, 0.15, 0.13],
        (8, 6, 4)[rinci],
        (0.97, 0.97, 0.97),
        KAIN,
    )
    kepala(f, 1.18, 0.03, rinci)
    f.gabung(pria(rinci, bahu_terbuka=False), (0, -0.62, 0))
    return f


def jauh(nama: str) -> Figur:
    """Bentuk paling ringkas untuk dilihat dari puluhan meter: badan, bahu, dan kepala."""
    f = Figur()
    wanita, roda = nama.startswith("wanita"), nama == "kursi-roda"

    def rupa(_, z, i):
        if not wanita and i >= 4:
            return (PUTIH, KULIT, 0, 0) if i == 4 else (RAMBUT, TETAP, 0, 0)
        return (0.97, 0.97, 0.97), KAIN, 0, 0

    c = [(0.04, 0, 0, 0.23, 0.2), (0.95, 0, 0, 0.18, 0.14), (1.36, 0, 0, 0.19, 0.13), (1.47, 0, 0, 0.07, 0.08), (1.58, 0, 0, 0.085, 0.1), (1.71, 0, 0, 0.05, 0.06)]  # fmt: skip
    f.kulit(c, 5, rupa)
    if roda:
        f.kulit([(0.05, 0, 0.62, 0.3, 0.32), (0.55, 0, 0.62, 0.26, 0.28), (1.0, 0, 0.6, 0.19, 0.12), (1.28, 0, 0.62, 0.06, 0.07)], 5, lambda *_: ((0.5, 0.5, 0.5), KAIN, 0, 0))  # fmt: skip
        f.titik = [(x, y - 0.62, z) for x, y, z in f.titik]
    return f


FIGUR = {
    "pria": lambda r: pria(r),
    "pria-tutup": lambda r: pria(r, bahu_terbuka=False, bungkuk=0.05),
    "wanita": lambda r: wanita(r),
    "wanita-lebar": lambda r: wanita(r, panjang=0.86, lebar=1.12),
    "kursi-roda": kursi_roda,
}


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for nama, buat in FIGUR.items():
        for r in range(3):
            f = buat(r)
            f.objek(f"{nama}-{r}")
            print("FIGUR", nama, r, sum(len(m) - 2 for m in f.muka), "segitiga", flush=True)
        jauh(nama).objek(f"{nama}-3")
    KELUAR.mkdir(parents=True, exist_ok=True)
    pilihan = {
        "filepath": str(KELUAR / "jamaah.glb"),
        "export_format": "GLB",
        "export_yup": True,
        "export_animations": False,
        "export_skins": False,
        "export_morph": False,
        "export_vertex_color": "ACTIVE",
        "export_all_vertex_colors": True,
        "export_materials": "EXPORT",
    }
    dikenal = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    bpy.ops.export_scene.gltf(**{k: v for k, v in pilihan.items() if k in dikenal})
    print("ditulis", (KELUAR / "jamaah.glb").stat().st_size, file=sys.stderr)


main()
