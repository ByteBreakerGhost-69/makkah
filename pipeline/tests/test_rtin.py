import numpy as np
import pytest

from terrain import rtin

N = 32


@pytest.fixture(scope="module")
def kisi():
    b, k = np.mgrid[: 2 * N + 1, : 2 * N + 1]
    acak = np.random.default_rng(1).normal(0, 0.4, b.shape)
    h = (20 * np.sin(b / 17) * np.cos(k / 23) + acak).astype(np.float32)
    return h, rtin.hitung_galat(h, 2 * N)


def _tinggi_dari_segitiga(h, tri):
    """Interpolasi barisentrik mandiri, untuk memeriksa `permukaan`."""
    hasil = np.full(h.shape, np.nan)
    for a, b, c in tri:
        lo, hi = np.min([a, b, c], 0), np.max([a, b, c], 0)
        titik = np.stack(np.mgrid[lo[0] : hi[0] + 1, lo[1] : hi[1] + 1], -1).reshape(-1, 2)
        m = np.stack([b - a, c - a], 1).astype(float)
        uv = np.linalg.solve(m, (titik - a).T).T
        w = np.column_stack([1 - uv.sum(1), uv])
        di_dalam = (w > -1e-9).all(1)
        i, j = titik[di_dalam].T
        hasil[i, j] = w[di_dalam] @ [h[tuple(a)], h[tuple(b)], h[tuple(c)]]
    return hasil


@pytest.mark.parametrize("n", [N, 2 * N])
@pytest.mark.parametrize("ambang", [0.0, 0.5, 5.0])
def test_permukaan_sama_dengan_segitiga(kisi, n, ambang):
    h, e = kisi
    r = rtin.permukaan(h, e, ambang, n)
    for baris in range(0, 2 * N, n):
        for kolom in range(0, 2 * N, n):
            tri = rtin.segitiga(e, ambang, baris, kolom, n)
            petak = np.s_[baris : baris + n + 1, kolom : kolom + n + 1]
            dari_mesh = _tinggi_dari_segitiga(h, tri)[petak]
            assert np.abs(dari_mesh - r[petak]).max() < 1e-4  # tidak ada NaN, jadi tidak bolong


def test_segitiga_menutup_petak_dan_menghadap_ke_atas(kisi):
    _, e = kisi
    tri = rtin.segitiga(e, 0.5, 0, N, N).astype(float)
    ba, ca = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    # Komponen y dari (b-a) x (c-a) dengan x = kolom, z = baris.
    atas = ba[:, 0] * ca[:, 1] - ba[:, 1] * ca[:, 0]
    assert (atas > 0).all()
    assert atas.sum() / 2 == N * N


def test_tepi_petak_setingkat_memakai_titik_yang_sama(kisi):
    _, e = kisi
    kiri, kanan = (rtin.segitiga(e, 0.5, 0, k, N).reshape(-1, 2) for k in (0, N))
    tepi_kiri, tepi_kanan = (set(t[t[:, 1] == N][:, 0].tolist()) for t in (kiri, kanan))
    assert tepi_kiri == tepi_kanan
    assert len(tepi_kiri) > 2


def test_galat_nol_mempertahankan_semua_titik(kisi):
    h, e = kisi
    assert np.array_equal(rtin.permukaan(h, e, 0.0, N), h)
