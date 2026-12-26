"""Mengambil landmark manasik di luar Haram dari OpenStreetMap: Jamarat, Namirah, Masy'aril Haram,
Jabal ar-Rahmah, Jabal Nur, dan rel Kereta Masyair.

Hasilnya data/osm-masyair.json, ikut git. Pakai: python -m osm.masyair
"""

from fetch import AKAR
from osm.haram import ambil, simpan

TUJUAN = AKAR / "data" / "osm-masyair.json"

JAMARAT = {
    "utama": 440922995,
    "atap_barat": 431617756,
    "lintang_barat": 431617754,
    "lintang_utara": 560209063,
    "lintang_timur": 431617751,
    "ramp_barat": 431617755,
    "ramp_utara": 431617753,
    "ramp_selatan": 431634032,
    "ramp_tenggara": 431617758,
    "ramp_timur": 431617759,
}
KANOPI = (556570041, 556570042, 556570043, 556570044)
ESKALATOR = (
    488854927, 488854928, 488854929, 488854931, 488854932, 488854933, 488855328, 488856476,
    488856477, 488856715, 488856716,
)  # fmt: skip
JAMRAH = {"ula": 4144223248, "wustha": 4144223249, "aqabah": 4144223250}
NAMIRAH = 112317307
MENARA_NAMIRAH = (722043140, 722043141, 722043142, 722043349, 722043350)
MASYARIL_HARAM = 457318293
BATU_RAHMAH = 503202191
TANGGA_RAHMAH = 844074133
PLAZA_RAHMAH = 112313780
PUNCAK_RAHMAH = 1236463804
JALUR_HIRA = 1356453284
GUA_HIRA = 3732559985
ARAFAH = 1377422823

WAY = (
    *JAMARAT.values(), *KANOPI, *ESKALATOR, NAMIRAH, *MENARA_NAMIRAH, MASYARIL_HARAM, BATU_RAHMAH,
    TANGGA_RAHMAH, PLAZA_RAHMAH, JALUR_HIRA, ARAFAH,
)  # fmt: skip
NODE = (*JAMRAH.values(), PUNCAK_RAHMAH, GUA_HIRA)

KUERI = f"""[out:json][timeout:90];
(
  way(id:{",".join(map(str, WAY))});
  node(id:{",".join(map(str, NODE))});
  way(21.33,39.85,21.44,40.0)["railway"~"subway|light_rail"];
  node(21.33,39.85,21.44,40.0)["railway"="station"];
);
out body geom;"""

if __name__ == "__main__":
    simpan(ambil(KUERI), TUJUAN, garis=("highway", "railway"))
