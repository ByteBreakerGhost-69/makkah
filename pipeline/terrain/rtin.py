"""Penyederhanaan kisi tinggi dengan RTIN (segitiga siku sama kaki yang dibelah dua).

Galat dihitung sekali untuk seluruh kisi, bukan per petak. Akibatnya titik di tepi dua petak
setingkat selalu dipakai atau dibuang bersama, jadi tidak ada celah di antara keduanya.
"""

import numpy as np

Larik = np.ndarray


def _ujung_diagonal(h: Larik, s: int) -> Larik:
    """Rata-rata ujung diagonal tiap bujur sangkar s. Arah diagonal berselang-seling."""
    p = h[::s, ::s]
    utama = (p[:-1, :-1] + p[1:, 1:]) / 2
    lawan = (p[:-1, 1:] + p[1:, :-1]) / 2
    b, k = np.indices(utama.shape, sparse=True)
    return np.where((b + k) % 2 == 0, utama, lawan)


def _anak_tepi(pusat: Larik, sumbu: int) -> Larik:
    """Terbesar dari pusat di kedua sisi sebuah tepi. Tepi luar hanya punya satu sisi."""
    bantal = [(0, 0), (0, 0)]
    bantal[sumbu] = (1, 1)
    p = np.pad(pusat, bantal)
    potong = [slice(None), slice(None)]
    potong[sumbu] = slice(None, -1)
    lain = [slice(None), slice(None)]
    lain[sumbu] = slice(1, None)
    return np.maximum(p[tuple(potong)], p[tuple(lain)])


def hitung_galat(h: Larik, s_maks: int) -> Larik:
    """Galat tiap titik bila ia dibuang, sudah termasuk semua titik turunannya."""
    e = np.zeros_like(h)
    s = 2
    while s <= s_maks:
        t = s // 2
        p = h[::s, ::s]
        datar = np.abs(h[::s, t::s] - (p[:, :-1] + p[:, 1:]) / 2)
        tegak = np.abs(h[t::s, ::s] - (p[:-1] + p[1:]) / 2)
        if s > 2:
            q = s // 4
            pusat = e[q::t, q::t]
            datar = np.maximum(
                datar,
                np.maximum(_anak_tepi(pusat[:, ::2], 0)[::2], _anak_tepi(pusat[:, 1::2], 0)[::2]),
            )
            tegak = np.maximum(
                tegak,
                np.maximum(_anak_tepi(pusat[::2], 1)[:, ::2], _anak_tepi(pusat[1::2], 1)[:, ::2]),
            )
        e[::s, t::s], e[t::s, ::s] = datar, tegak
        tengah = np.abs(h[t::s, t::s] - _ujung_diagonal(h, s))
        for anak in (datar[:-1], datar[1:], tegak[:, :-1], tegak[:, 1:]):
            tengah = np.maximum(tengah, anak)
        e[t::s, t::s] = tengah
        s *= 2
    return e


def permukaan(h: Larik, e: Larik, ambang: float, n: int) -> Larik:
    """Tinggi mesh sederhana di setiap titik kisi. `h` tersusun dari petak n x n sel."""
    r = np.empty_like(h)
    r[::n, ::n] = h[::n, ::n]
    s = n
    while s >= 2:
        t = s // 2
        pilih = np.s_[t::s, t::s]
        r[pilih] = np.where(e[pilih] > ambang, h[pilih], _ujung_diagonal(r, s))
        p = r[::s, ::s]
        for pilih, rata in (
            (np.s_[::s, t::s], (p[:, :-1] + p[:, 1:]) / 2),
            (np.s_[t::s, ::s], (p[:-1] + p[1:]) / 2),
        ):
            r[pilih] = np.where(e[pilih] > ambang, h[pilih], rata)
        s = t
    return r


def segitiga(e: Larik, ambang: float, baris: int, kolom: int, n: int) -> Larik:
    """Segitiga satu petak sebagai larik (m, 3, 2) berisi (baris, kolom), menghadap ke atas."""
    b0, k0, b1, k1 = baris, kolom, baris + n, kolom + n
    # Urutan titik: ujung sisi miring a, ujung b, siku c.
    if (baris // n + kolom // n) % 2 == 0:
        t = [[(b0, k0), (b1, k1), (b0, k1)], [(b1, k1), (b0, k0), (b1, k0)]]
    else:
        t = [[(b1, k0), (b0, k1), (b0, k0)], [(b0, k1), (b1, k0), (b1, k1)]]
    depan, selesai = np.array(t, dtype=np.int32), []
    while len(depan):
        a, b, c = depan[:, 0], depan[:, 1], depan[:, 2]
        jumlah = a + b
        m = jumlah // 2
        # Sisi miring terpendek tidak punya titik tengah di kisi.
        belah = (np.abs(a - b).max(axis=1) > 1) & (e[m[:, 0], m[:, 1]] > ambang)
        selesai.append(depan[~belah])
        a, b, c, m = a[belah], b[belah], c[belah], m[belah]
        depan = np.concatenate([np.stack([c, a, m], 1), np.stack([b, c, m], 1)])
    hasil = np.concatenate(selesai)
    a, b, c = hasil[:, 0], hasil[:, 1], hasil[:, 2]
    silang = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    # x = kolom, z = baris. Menghadap +y bila silang (b-a) x (c-a) di sumbu y positif.
    balik = silang < 0
    hasil[balik] = hasil[balik][:, [0, 2, 1]]
    return hasil
