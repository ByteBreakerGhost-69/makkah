"""Mengekstrusi tapak menjadi dinding dan atap, siap dijadikan petak GLB."""

from dataclasses import dataclass

import mapbox_earcut
import numpy as np
import shapely

FASAD_MAKS_M = 256.0
"""u sepanjang dinding dan v turun dari atap, disimpan sebagai 0 sampai 1 dari panjang ini, jadi teliti 4 mm di uint16."""


@dataclass
class Gedung:
    """Satu baris per gedung. Koordinat dunia, y = 0 di lantai Mataf."""

    tapak: np.ndarray
    dasar: np.ndarray
    atap: np.ndarray
    warna: np.ndarray
    """(n, 4) uint8 untuk dinding: rgb albedo sRGB dan benih acak."""
    warna_atap: np.ndarray
    """(n, 3) uint8 dari citra, supaya atap menyatu dengan tanah saat dilihat dari udara."""
    tenda: np.ndarray
    """(n,) benar bila atapnya deretan limas kain."""


MODUL_TENDA_M = 8.0
"""Modul baku tenda Mina 8 x 8 m, sama dengan `mina.modul_tenda_lebar` di registri."""
PUNCAK_TENDA_M = 2.3
"""Naiknya limas dari tepi atap. Tidak bersumber: tingkat C."""


def atap_tenda(tapak: shapely.Polygon, atap: float) -> tuple[np.ndarray, np.ndarray] | None:
    """Limas per modul di atas tapak yang hampir persegi. Simpul alasnya dipakai bersama."""
    kotak = shapely.minimum_rotated_rectangle(tapak)
    if kotak.geom_type != "Polygon" or tapak.area < 0.72 * kotak.area:
        return None
    a, b, _, d = shapely.get_coordinates(kotak)[:4]
    u, v = b - a, d - a
    if u[0] * v[1] - u[1] * v[0] > 0:
        u, v = v, u
    m, n = (max(1, round(float(np.hypot(*k)) / MODUL_TENDA_M)) for k in (u, v))
    s, t = np.meshgrid(np.arange(m + 1) / m, np.arange(n + 1) / n)
    alas = a + s.ravel()[:, None] * u + t.ravel()[:, None] * v
    s, t = np.meshgrid((np.arange(m) + 0.5) / m, (np.arange(n) + 0.5) / n)
    ujung = a + s.ravel()[:, None] * u + t.ravel()[:, None] * v
    titik = np.concatenate(
        [
            np.column_stack([alas[:, 0], np.full(len(alas), atap), alas[:, 1]]),
            np.column_stack([ujung[:, 0], np.full(len(ujung), atap + PUNCAK_TENDA_M), ujung[:, 1]]),
        ]
    )
    k = (np.arange(n)[:, None] * (m + 1) + np.arange(m)).ravel()
    p = len(alas) + np.arange(m * n)
    sisi = [(k, k + 1), (k + 1, k + m + 2), (k + m + 2, k + m + 1), (k + m + 1, k)]
    return titik, np.concatenate([np.column_stack([i, j, p]) for i, j in sisi])


def mesh(g: Gedung, pilih: np.ndarray) -> dict:
    """Dinding punya simpul sendiri per sisi supaya normalnya tajam."""
    posisi, normal, fasad, warna, indeks = [], [], [], [], []
    mulai = 0
    for i in pilih:
        poligon, dasar, atap = g.tapak[i], g.dasar[i], g.atap[i]
        cincin = [poligon.exterior, *poligon.interiors]
        titik = [shapely.get_coordinates(c)[:-1] for c in cincin]
        for p in titik:
            q = np.roll(p, -1, axis=0)
            sisi = q - p
            panjang = np.hypot(sisi[:, 0], sisi[:, 1])
            n = len(p)
            # Poligon berlawanan jarum jam di (x, z), jadi keluar adalah (dz, -dx).
            keluar = np.column_stack([sisi[:, 1], np.zeros(n), -sisi[:, 0]]) / panjang[:, None]
            sudut = np.stack(
                [
                    np.column_stack([p[:, 0], np.full(n, dasar), p[:, 1]]),
                    np.column_stack([q[:, 0], np.full(n, dasar), q[:, 1]]),
                    np.column_stack([q[:, 0], np.full(n, atap), q[:, 1]]),
                    np.column_stack([p[:, 0], np.full(n, atap), p[:, 1]]),
                ],
                axis=1,
            )
            posisi.append(sudut.reshape(-1, 3))
            normal.append(np.repeat(keluar, 4, axis=0))
            u = np.zeros((n, 4))
            u[:, 1] = u[:, 2] = np.minimum(panjang, FASAD_MAKS_M)
            v = np.zeros((n, 4))
            v[:, :2] = min(atap - dasar, FASAD_MAKS_M)
            fasad.append(np.stack([u, v], -1).reshape(-1, 2) / FASAD_MAKS_M)
            k = mulai + 4 * np.arange(n)[:, None]
            indeks.append(k + [0, 2, 1])
            indeks.append(k + [0, 3, 2])
            mulai += 4 * n
        kain = atap_tenda(poligon, atap) if g.tenda[i] else None
        if kain is not None:
            alas, tri = kain
            posisi.append(alas)
            normal.append(np.tile([0.0, 1.0, 0.0], (len(alas), 1)))
            fasad.append(np.zeros((len(alas), 2)))
            indeks.append(tri + mulai)
            mulai += len(alas)
            warna.append(np.tile(g.warna[i], (sum(4 * len(t) for t in titik), 1)))
            warna.append(np.tile(g.warna[i], (len(alas), 1)))
            continue
        semua = np.concatenate(titik)
        akhir = np.cumsum([len(t) for t in titik]).astype(np.uint32)
        tri = mapbox_earcut.triangulate_float64(semua, akhir).reshape(-1, 3).astype(np.int64)
        a, b, c = semua[tri[:, 0]], semua[tri[:, 1]], semua[tri[:, 2]]
        ab, ac = b - a, c - a
        # Menghadap +y bila komponen y dari (b-a) x (c-a) positif.
        turun = ab[:, 1] * ac[:, 0] - ab[:, 0] * ac[:, 1] < 0
        tri[turun] = tri[turun][:, [0, 2, 1]]
        posisi.append(np.column_stack([semua[:, 0], np.full(len(semua), atap), semua[:, 1]]))
        normal.append(np.tile([0.0, 1.0, 0.0], (len(semua), 1)))
        fasad.append(np.zeros((len(semua), 2)))
        indeks.append(tri + mulai)
        mulai += len(semua)
        warna.append(np.tile(g.warna[i], (sum(4 * len(t) for t in titik), 1)))
        warna.append(np.tile([*g.warna_atap[i], g.warna[i, 3]], (len(semua), 1)).astype(np.uint8))
    return {
        "posisi": np.concatenate(posisi),
        "normal": np.concatenate(normal),
        "fasad": np.concatenate(fasad),
        "warna": np.concatenate(warna),
        "indeks": np.concatenate(indeks),
    }
