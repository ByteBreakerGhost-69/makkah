import json
import struct
from functools import cache

import numpy as np
import pytest
import shapely

from geo.crs import KERANGKA, elevation_to_world_y
from terrain import detail, fill, glb, mask, qa, rtin, wilayah
from terrain.fetch import KELUARAN, Dem, baca, dem_asli
from terrain.koreksi import Koreksi, koreksi, titik_kontrol

ada_keluaran = pytest.mark.skipif(
    not (KELUARAN / "terrain.json").exists(),
    reason="jalankan dulu: python -m terrain.build --bbox makkah",
)

# --- Data buatan: jalan di CI tanpa unduhan


def dem_buatan(bentuk=(60, 70), lon=39.75, lat=21.40) -> Dem:
    """Potongan kecil, biasanya jauh dari Haram, dengan ukuran sel GLO-30, permukaannya lereng rata."""
    from rasterio import Affine

    transform = Affine(1 / 3600, 0, lon, 0, -1 / 3600, lat)
    b, k = np.indices(bentuk)
    return Dem((300 + 0.8 * b + 0.5 * k).astype(np.float32), transform)


def kotak(dem: Dem, b0, k0, b1, k1):
    kiri, atas = dem.transform @ (k0, b0)
    kanan, bawah = dem.transform @ (k1, b1)
    return shapely.box(kiri, bawah, kanan, atas)


@pytest.fixture(scope="module")
def lereng():
    """Lereng dengan blok gedung 9 m, sebuah menara, dan bukit alami tanpa gedung."""
    dem = dem_buatan()
    tanah = dem.tinggi.copy()
    b, k = np.indices(tanah.shape)
    tanah += 60 * np.exp(-((b - 48) ** 2 + (k - 14) ** 2) / 30).astype(np.float32)
    permukaan = tanah.copy()
    tapak, tinggi = [], []
    for i in range(36, 56, 3):
        permukaan[i : i + 2, 50:52] += 9
        tapak.append(kotak(dem, i, 50, i + 2, 52))
        tinggi.append(0)
    permukaan[40:43, 60:63] += 80
    tapak.append(kotak(dem, 40, 60, 43, 63))
    tinggi.append(120)
    k_ = koreksi(Dem(permukaan, dem.transform), np.array(tapak), np.array(tinggi))
    return k_, tanah


def test_di_luar_masker_tidak_ada_yang_berubah(lereng):
    k, _ = lereng
    assert 0.02 < k.masker.mean() < 0.9
    assert np.array_equal(k.tanah.tinggi[~k.masker], k.asli.tinggi[~k.masker])


def test_gedung_hilang_dan_lereng_kembali(lereng):
    k, tanah = lereng
    periksa = k.masker
    assert not k.haram.any()
    sebelum = np.abs(k.asli.tinggi - tanah)[periksa]
    sesudah = np.abs(k.tanah.tinggi - tanah)[periksa]
    assert sebelum.max() == pytest.approx(80, abs=0.1)
    assert sesudah.max() < 3
    assert np.sqrt((sesudah**2).mean()) < 1


def test_bukit_tidak_ikut_diratakan(lereng):
    k, tanah = lereng
    assert k.tanah.tinggi[48, 14] == tanah[48, 14]


def test_tonjolan_menemukan_gedung_tapi_bukan_lereng():
    x = z = np.arange(-300, 301, 8.5)
    xx, zz = np.meshgrid(x, z)
    lereng_rata = 0.4 * xx - 0.2 * zz
    tapak = np.array([shapely.box(-30, 40, 30, 90), shapely.box(900, 0, 990, 90)])
    gedung = lereng_rata + 12 * ((np.abs(xx) < 30) & (zz > 40) & (zz < 90))
    assert qa.tonjolan_gedung(lereng_rata, x, z, tapak, 400) == {0: pytest.approx(0, abs=1e-6)}
    assert qa.tonjolan_gedung(gedung, x, z, tapak, 400) == {0: pytest.approx(12, abs=1e-6)}


def test_isi_mengembalikan_bidang_miring():
    dem = dem_buatan()
    masker = np.zeros(dem.tinggi.shape, bool)
    masker[10:40, 10:50] = True
    rusak = np.where(masker, 9999, dem.tinggi)
    hasil = fill.isi(rusak, masker, dem.ukuran_sel_m(), [])
    assert np.abs(hasil - dem.tinggi).max() < 0.05


def test_lembah_sempit_bertenda_tidak_ambles():
    """Regresi: lembah Mina pernah turun 15 m karena ditarik lereng di kedua sisinya."""
    dem = dem_buatan((80, 60))
    b, k = np.indices(dem.tinggi.shape)
    dari_tengah = np.maximum(np.abs(k - 30) - 6, 0)
    lembah = (300 + 0.6 * b + 14 * dari_tengah).astype(np.float32)
    tapak = [kotak(dem, i, j, i + 1, j + 1) for i in range(5, 75) for j in range(24, 37)]
    hasil = koreksi(Dem(lembah, dem.transform), np.array(tapak), np.zeros(len(tapak)))
    assert np.abs(hasil.tanah.tinggi - lembah)[:, 26:35].max() < 2


def test_masker_mencapai_45_meter():
    dem = dem_buatan()
    g = mask.gedung(dem, np.array([kotak(dem, 30, 30, 31, 31)]), np.array([0]))
    x, z = dem.dunia()
    setengah_selatan, setengah_timur = (s / 2 for s in dem.ukuran_sel_m())
    dx = np.maximum(np.abs(x - x[30, 30]) - setengah_timur, 0)
    dz = np.maximum(np.abs(z - z[30, 30]) - setengah_selatan, 0)
    jarak = np.hypot(dx, dz)
    assert g.dekat[jarak < 35].all()
    assert not g.dekat[jarak > 55].any()


def test_noise_dibatasi_dan_nol_di_jalan(monkeypatch):
    monkeypatch.setattr(detail, "SEL", 256)
    b, _ = np.indices((257, 257))
    y = (b * wilayah.SPASI_M * 0.8).astype(np.float32)
    jalan = np.zeros(y.shape, bool)
    jalan[:, 100:104] = True
    n = detail.noise(y, jalan)
    assert (n[jalan] == 0).all()
    assert 0.8 < np.abs(n).max() <= detail.AMPLITUDO_MAKS_M
    datar = detail.noise(np.zeros_like(y), jalan)
    assert np.abs(datar).max() <= detail.AMPLITUDO_PASIR_M + 1e-6


def baca_glb(isi: bytes):
    assert isi[:4] == b"glTF"
    assert struct.unpack("<I", isi[8:12])[0] == len(isi)
    panjang = struct.unpack("<I", isi[12:16])[0]
    dok, biner = json.loads(isi[20 : 20 + panjang]), isi[28 + panjang :]

    def larik(i, tipe, lebar):
        a = dok["accessors"][i]
        awal = dok["bufferViews"][a["bufferView"]]["byteOffset"]
        return np.frombuffer(biner, tipe, a["count"] * lebar, awal).reshape(-1, lebar)

    tipe = "<u2" if dok["accessors"][2]["componentType"] == 5123 else "<u4"
    return dok, larik(0, "<f4", 3), larik(2, tipe, 1).reshape(-1, 3)


def test_glb_berada_di_tempatnya_dan_punya_rok_menghadap_keluar():
    n = 32
    b, k = np.indices((2 * n + 1, 2 * n + 1))
    y = (5 * np.sin(b / 5) + 3 * np.cos(k / 7)).astype(np.float32)
    e = rtin.hitung_galat(y, 2 * n)
    dok, posisi, tri = baca_glb(glb.tulis(glb.bangun(rtin.segitiga(e, 0.1, n, 0, n), y, n, 20)))
    pusat = np.array(dok["nodes"][0]["translation"])
    dunia = posisi + pusat
    s = wilayah.SPASI_M
    assert dunia[:, 0].min() == wilayah.X0
    assert dunia[:, 2].min() == wilayah.Z0 + n * s
    assert np.ptp(dunia[:, 0]) == np.ptp(dunia[:, 2]) == n * s

    permukaan = dok["meshes"][0]["extras"]["segitiga_permukaan"]
    v = dunia[tri[permukaan:]]
    arah = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
    keluar = v.mean(axis=1) - pusat
    assert len(v) > 0
    assert ((arah[:, [0, 2]] * keluar[:, [0, 2]]).sum(axis=1) > 0).all()
    assert np.ptp(v[..., 1], axis=1).min() >= 20 - 6
    v = dunia[tri[:permukaan]]
    assert (np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])[:, 1] > 0).all()


# --- Kriteria PRD-07 pada data asli


@cache
def hasil() -> tuple[Koreksi, dict, dict]:
    """Berkas keluaran, laporan build, dan angka yang dihitung ulang dari berkas itu."""
    asli, tanah, masker = (
        baca(KELUARAN / f"{nama}.tif") for nama in ("dem_asli", "dem_koreksi", "masker")
    )
    k = Koreksi(asli, tanah, masker.tinggi > 0, mask.masker_haram(asli))
    laporan = json.loads((KELUARAN / "terrain.json").read_text(encoding="utf-8"))
    return k, laporan, qa.angka(k, mask.ke_dunia(mask.tapak_bangunan()[0]))


@ada_keluaran
def test_ac_07_1_di_luar_masker_rmse_di_bawah_setengah_meter():
    k, _, angka = hasil()
    assert angka["rmse_di_luar_masker_m"] < 0.5
    assert np.array_equal(k.asli.tinggi, dem_asli().tinggi)


@ada_keluaran
def test_ac_07_2_tidak_ada_tonjolan_gedung_di_dekat_kaabah():
    _, laporan, angka = hasil()
    assert angka["tonjolan_400m_sebelum_m"] > 3, "pemeriksanya harus bisa menemukan gedung"
    assert angka["tonjolan_400m_sesudah_m"] <= 3
    assert angka["tonjolan_400m_sesudah_m"] == laporan["tonjolan_400m_sesudah_m"]


@ada_keluaran
def test_mataf_datar_di_y_nol():
    k, _, _ = hasil()
    y = elevation_to_world_y(k.tanah.di_kisi())
    x = wilayah.X0 + np.arange(wilayah.SEL + 1) * wilayah.SPASI_M
    z = wilayah.Z0 + np.arange(wilayah.SEL + 1) * wilayah.SPASI_M
    mataf = np.hypot(x[None, :], z[:, None]) < 45
    assert np.abs(y[mataf]).max() < 0.3


@ada_keluaran
def test_galat_tingkat_dan_batas_petak():
    _, laporan, _ = hasil()
    tingkat = laporan["tingkat"]
    assert len(tingkat) == 6
    assert tingkat[5]["galat_m"] <= 0.5
    assert tingkat[3]["galat_m"] <= 4


def test_ac_07_4_elevasi_mataf_terisi_dan_bersumber():
    assert isinstance(KERANGKA["mataf_elevasi_m"], float)
    assert "copdem-glo30" in KERANGKA["mataf_elevasi_sumber"]
    nomor, elevasi = titik_kontrol(dem_buatan(lon=39.817, lat=21.431))
    assert len(nomor) > 9
    assert (elevasi[:9] == KERANGKA["mataf_elevasi_m"]).all()
