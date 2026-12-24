import pytest

import data


def test_daftar_menandai_sumber_terlarang(capsys):
    data.main(["daftar"])
    baris = {b.split()[0]: b for b in capsys.readouterr().out.splitlines()}
    assert "DILARANG" in baris["google-3d-tiles"]
    assert "ODbL" in baris["osm"]


def test_perintah_tak_dikenal_gagal():
    with pytest.raises(SystemExit):
        data.main(["hapus-semua"])
