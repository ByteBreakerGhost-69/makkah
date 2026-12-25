"""Mengganti tinggi sel yang tercemar gedung dengan perkiraan tinggi tanah.

Di kota yang padat, masker menutup lembah selebar ratusan meter. Menginterpolasi dari tepi saja
mengubah lembah menjadi jembatan antar bukit dan meratakan bukit yang berpenghuni. Karena itu dua
hal ditambahkan: sel yang tidak menonjol dari sekitarnya menjadi pegangan lunak, dan hasilnya dijepit di antara
DEM dan DEM dikurangi pengaruh gedung terbesar yang masuk akal. Lihat docs/keputusan/0006-terrain.md.
"""

import numpy as np
from scipy import sparse
from scipy.ndimage import binary_dilation, gaussian_filter, grey_opening, minimum_filter
from scipy.sparse.linalg import splu

SIGMA_TREN_SEL = 4
JENDELA_BIASA_SEL = 3
JENDELA_TINGGI_SEL = 7
"""Di sekitar gedung 25 m ke atas, celah di antara gedung lebih jarang."""
TONJOLAN_WAJAR_M = 0.5
BOBOT_JALAN = 0.3
BOBOT_TITIK_KONTROL = 100.0
TEGANGAN = 0.02
"""Sedikit tegangan membran, supaya thin plate spline tidak melambung di area lebar."""
PENGARUH_TANPA_GEDUNG_M = 3.0
PENGARUH_GEDUNG_M = 12.0
"""Batas kenaikan DEM akibat gedung biasa. Bukan ukuran gedung, hanya pengaman interpolasi."""


def calon_tanah(tinggi: np.ndarray, masker: np.ndarray, gedung_tinggi: np.ndarray) -> np.ndarray:
    """Sel yang tidak menonjol dari sekitarnya setelah kemiringan lereng dikurangkan.

    Bukan hanya sel terendah: di lembah yang mulus, pegangan yang jarang membuat lereng curam di
    kedua sisinya menarik spline belasan meter ke bawah tanah.
    """
    sisa = tinggi - gaussian_filter(tinggi, SIGMA_TREN_SEL)
    biasa = sisa - grey_opening(sisa, (JENDELA_BIASA_SEL,) * 2) < TONJOLAN_WAJAR_M
    jarang = sisa - grey_opening(sisa, (JENDELA_TINGGI_SEL,) * 2) < TONJOLAN_WAJAR_M
    return masker & np.where(gedung_tinggi, jarang, biasa)


def jepit(
    isian: np.ndarray, asli: np.ndarray, tutupan: np.ndarray, gedung_tinggi: np.ndarray
) -> np.ndarray:
    """Tanah tidak lebih tinggi dari DEM, dan tidak lebih rendah dari DEM dikurangi gedung.

    `tutupan` adalah bagian sel yang tertutup tapak. Di sekitar gedung
    tinggi batas bawahnya sel terendah di sekitarnya, karena tinggi gedungnya tidak terbatas.
    """
    pengaruh = PENGARUH_TANPA_GEDUNG_M + PENGARUH_GEDUNG_M * np.clip(tutupan * 2, 0, 1)
    celah = minimum_filter(asli, JENDELA_TINGGI_SEL) - PENGARUH_TANPA_GEDUNG_M
    bawah = np.where(gedung_tinggi, celah, asli - pengaruh)
    return np.clip(isian, bawah, asli)


def _beda(bentuk: tuple[int, int], sel_m: tuple[float, float]):
    """Turunan pertama dan kedua di kisi, dalam satuan sel utara-selatan."""
    b, k = bentuk
    skala = sel_m[0] / sel_m[1]

    def d1(n):
        return sparse.diags([-np.ones(n - 1), np.ones(n - 1)], [0, 1], shape=(n - 1, n))

    def d2(n):
        d = sparse.diags([np.ones(n - 1), np.full(n, -2.0), np.ones(n - 1)], [-1, 0, 1]).tolil()
        d[0], d[-1] = 0, 0
        return d.tocsr()

    ib, ik = sparse.identity(b), sparse.identity(k)
    laplace = sparse.kron(d2(b), ik) + skala**2 * sparse.kron(ib, d2(k))
    gradien = sparse.vstack([sparse.kron(d1(b), ik), skala * sparse.kron(ib, d1(k))])
    return laplace.tocsr(), gradien.tocsr()


def isi(
    tinggi: np.ndarray,
    masker: np.ndarray,
    sel_m: tuple[float, float],
    pegangan: list[tuple[np.ndarray, np.ndarray, float]],
) -> np.ndarray:
    """Thin plate spline bertegangan. Sel di luar masker tidak berubah sama sekali.

    `pegangan` berisi (nomor sel, tinggi, bobot).
    """
    nomor = np.flatnonzero(masker)
    if len(nomor) == 0:
        return tinggi.copy()
    laplace, gradien = _beda(tinggi.shape, sel_m)
    sekitar = np.flatnonzero(binary_dilation(masker, np.ones((3, 3))))
    laplace = laplace[sekitar]
    gradien = gradien[np.unique(gradien[:, nomor].nonzero()[0])]
    tahu = np.where(masker, 0, tinggi).ravel().astype(np.float64)

    lap, gra = laplace[:, nomor], gradien[:, nomor]
    a = lap.T @ lap + TEGANGAN * (gra.T @ gra)
    kanan = -(lap.T @ (laplace @ tahu)) - TEGANGAN * (gra.T @ (gradien @ tahu))
    urutan = np.full(tinggi.size, -1)
    urutan[nomor] = np.arange(len(nomor))
    bobot = np.zeros(len(nomor))
    for sel, nilai, w in pegangan:
        i = urutan[sel]
        if (i < 0).any():
            raise ValueError("pegangan berada di luar masker")
        np.add.at(bobot, i, w)
        np.add.at(kanan, i, w * nilai)
    a = (a + sparse.diags(bobot)).tocsc()
    faktor = splu(
        a, permc_spec="MMD_AT_PLUS_A", options={"SymmetricMode": True}, diag_pivot_thresh=0
    )
    hasil = tinggi.astype(np.float64).ravel()
    hasil[nomor] = faktor.solve(kanan)
    return hasil.reshape(tinggi.shape).astype(tinggi.dtype)


def haluskan(tinggi: np.ndarray, masker: np.ndarray, sigma: float = 1.0) -> np.ndarray:
    """Hanya area terisi yang berubah, jadi gunung di luar masker tetap tajam."""
    return np.where(masker, gaussian_filter(tinggi, sigma), tinggi)
