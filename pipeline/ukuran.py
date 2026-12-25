"""Pembaca data/ukuran.json untuk skrip landmark. Sama dengan packages/shared/src/ukuran.ts.

Tidak memakai paket luar, jadi bisa diimpor dari Python milik Blender.
"""

import json
from pathlib import Path

BERKAS = Path(__file__).resolve().parent.parent / "data" / "ukuran.json"


class Pembaca:
    def __init__(self, berkas: Path = BERKAS) -> None:
        isi = json.loads(Path(berkas).read_text(encoding="utf-8"))
        self._peta = {u["id"]: u for u in isi["ukuran"]}

    def info(self, id_ukuran: str) -> dict:
        try:
            return self._peta[id_ukuran]
        except KeyError:
            raise KeyError(f'Ukuran "{id_ukuran}" tidak ada di data/ukuran.json') from None

    def ukuran(self, id_ukuran: str) -> float:
        nilai = self.info(id_ukuran)["nilai"]
        if nilai is None:
            raise ValueError(f'Ukuran "{id_ukuran}" belum punya nilai')
        if isinstance(nilai, list):
            raise TypeError(f'Ukuran "{id_ukuran}" berupa daftar, pakai daftar_ukuran')
        return nilai

    def daftar_ukuran(self, id_ukuran: str) -> list[float]:
        nilai = self.info(id_ukuran)["nilai"]
        if not isinstance(nilai, list):
            raise TypeError(f'Ukuran "{id_ukuran}" bukan daftar')
        return nilai


_bawaan = Pembaca()
info = _bawaan.info
ukuran = _bawaan.ukuran
daftar_ukuran = _bawaan.daftar_ukuran
