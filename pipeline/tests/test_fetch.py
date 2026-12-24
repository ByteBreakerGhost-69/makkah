import functools
import hashlib
import http.server
import json
import threading
from datetime import date

import pytest

import data
import fetch

ISI = {"a.bin": b"petak barat", "b.bin": b"petak timur"}


@pytest.fixture
def server(tmp_path):
    folder = tmp_path / "server"
    folder.mkdir()
    for nama, isi in ISI.items():
        (folder / nama).write_bytes(isi)
    penangan = functools.partial(http.server.SimpleHTTPRequestHandler, directory=folder)
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), penangan) as s:
        threading.Thread(target=s.serve_forever, daemon=True).start()
        yield f"http://127.0.0.1:{s.server_port}", folder
        s.shutdown()


@pytest.fixture
def proyek(tmp_path, server):
    akar = tmp_path / "proyek"
    (akar / "data").mkdir(parents=True)
    dasar = {
        "id": "uji",
        "lisensi": "CC0",
        "atribusi": ["Uji"],
        "dipakai": True,
        "unduhan": [f"{server[0]}/{nama}" for nama in ISI],
        "tanggal_ambil": None,
        "sha256": None,
        "catatan": "catatan uji",
    }

    def tulis(**ubah):
        isi = {"sumber": [{**dasar, **ubah}]}
        (akar / "data" / "sumber.json").write_text(json.dumps(isi), encoding="utf-8")
        return akar

    return tulis


def tercatat(akar):
    return fetch.baca(akar / "data" / "sumber.json")["sumber"][0]


def test_unduh_mencatat_hash_dan_tanggal(proyek):
    akar = proyek()
    berkas = fetch.ambil("uji", akar=akar)
    assert [b.read_bytes() for b in berkas] == list(ISI.values())
    assert berkas[0].parent == akar / "pipeline" / "raw" / "uji"
    hash_berkas = [hashlib.sha256(isi).hexdigest() for isi in ISI.values()]
    assert tercatat(akar)["sha256"] == hashlib.sha256("\n".join(hash_berkas).encode()).hexdigest()
    assert tercatat(akar)["tanggal_ambil"] == date.today().isoformat()


def test_berkas_yang_sudah_ada_tidak_diunduh_lagi(proyek, server):
    akar = proyek()
    fetch.ambil("uji", akar=akar)
    (server[1] / "a.bin").write_bytes(b"berubah di server")
    assert fetch.ambil("uji", akar=akar)[0].read_bytes() == ISI["a.bin"]


def test_isi_berbeda_ditolak_kecuali_diperbarui(proyek, server):
    akar = proyek()
    berkas = fetch.ambil("uji", akar=akar)
    lama = tercatat(akar)["sha256"]
    berkas[0].write_bytes(b"rusak")
    with pytest.raises(fetch.Ditolak, match="berbeda dari sha256"):
        fetch.ambil("uji", akar=akar)
    (server[1] / "a.bin").write_bytes(b"edisi baru")
    fetch.ambil("uji", akar=akar, perbarui=True)
    assert tercatat(akar)["sha256"] != lama


@pytest.mark.parametrize(
    ("ubah", "pesan"),
    [
        ({"lisensi": " "}, "belum punya lisensi"),
        ({"atribusi": []}, "belum punya lisensi"),
        ({"dipakai": False}, "tidak boleh dipakai"),
        ({"unduhan": []}, "tidak diunduh langsung"),
        ({"id": "lain"}, "tidak ada di data/sumber.json"),
    ],
)
def test_sumber_yang_ditolak(proyek, ubah, pesan):
    akar = proyek(**ubah)
    with pytest.raises(fetch.Ditolak, match=pesan):
        fetch.ambil("uji", akar=akar)
    assert not (akar / "pipeline").exists()


def test_disk_hampir_penuh_ditolak(proyek, monkeypatch):
    akar = proyek()
    monkeypatch.setattr(fetch, "SISA_DISK_MINIMAL", 10**18)
    with pytest.raises(fetch.Ditolak, match="ruang disk"):
        fetch.ambil("uji", akar=akar)


def test_perintah_menolak_google():
    with pytest.raises(SystemExit, match="tidak boleh dipakai"):
        data.main(["fetch", "google-3d-tiles"])
