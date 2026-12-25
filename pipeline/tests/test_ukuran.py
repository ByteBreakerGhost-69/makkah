import json

import pytest

import ukuran


def test_membaca_registri_proyek():
    assert ukuran.ukuran("kaaba.tinggi") == 13.1
    assert ukuran.daftar_ukuran("mina.modul_tenda_panjang") == [6, 8, 12]
    assert ukuran.info("kaaba.tinggi")["status"] == "konflik"


def test_pembaca_mengikuti_isi_json(tmp_path):
    isi = json.loads(ukuran.BERKAS.read_text(encoding="utf-8"))
    next(u for u in isi["ukuran"] if u["id"] == "abraj.jam")["nilai"] = 123
    berkas = tmp_path / "ukuran.json"
    berkas.write_text(json.dumps(isi), encoding="utf-8")
    assert ukuran.Pembaca(berkas).ukuran("abraj.jam") == 123


def test_menolak_id_salah_nilai_kosong_dan_bentuk_tertukar(tmp_path):
    with pytest.raises(KeyError, match="tidak ada di data/ukuran.json"):
        ukuran.ukuran("kaaba.lebar")
    with pytest.raises(TypeError, match="pakai daftar_ukuran"):
        ukuran.ukuran("mina.modul_tenda_panjang")
    with pytest.raises(TypeError, match="bukan daftar"):
        ukuran.daftar_ukuran("kaaba.tinggi")
    berkas = tmp_path / "ukuran.json"
    berkas.write_text('{"ukuran": [{"id": "a.b", "nilai": null}]}', encoding="utf-8")
    with pytest.raises(ValueError, match="belum punya nilai"):
        ukuran.Pembaca(berkas).ukuran("a.b")
