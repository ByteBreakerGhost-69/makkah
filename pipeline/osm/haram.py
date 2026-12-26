"""Mengambil bagian bangunan kawasan Haram dari OpenStreetMap (Simple 3D Buildings).

Hasilnya data/osm-haram.json, ikut git karena OSM berubah setiap hari. Pakai: python -m osm.haram
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

from fetch import AKAR

TUJUAN = AKAR / "data" / "osm-haram.json"
KUERI = """[out:json][timeout:90];
(
  way(around:950,21.4232,39.8256)["building:part"];
  relation(around:950,21.4232,39.8256)["building:part"];
  relation(around:950,21.4232,39.8256)["building"];
  way(around:300,21.4225,39.8262)["building"];
  way(around:420,21.4225,39.8262)["highway"]["indoor"="yes"];
  way(around:420,21.4225,39.8262)["highway"="steps"];
  node(around:950,21.4232,39.8256)["entrance"]["name"];
);
out body geom;"""
SERVER = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
)
TAG = (
    "name", "name:en", "building", "building:part", "height", "min_height", "building:colour",
    "building:material", "building:levels", "roof:shape", "roof:height", "roof:colour",
    "roof:orientation", "level", "layer", "bridge", "natural", "railway", "landuse", "highway", "indoor", "entrance", "ref",
)  # fmt: skip


def cincin(anggota: list[list]) -> list[list]:
    """Menyambung potongan garis relasi menjadi cincin tertutup."""
    sisa, hasil = [list(a) for a in anggota], []
    while sisa:
        kini = sisa.pop(0)
        while kini[0] != kini[-1]:
            for i, s in enumerate(sisa):
                if s[0] == kini[-1]:
                    kini += s[1:]
                elif s[-1] == kini[-1]:
                    kini += s[::-1][1:]
                else:
                    continue
                sisa.pop(i)
                break
            else:
                break
        if kini[0] == kini[-1] and len(kini) > 3:
            hasil.append(kini)
    return hasil


def ambil(kueri: str) -> dict:
    """Menjalankan kueri Overpass di server pertama yang menjawab."""
    for alamat in SERVER:
        try:
            permintaan = urllib.request.Request(
                alamat,
                urllib.parse.urlencode({"data": kueri}).encode(),
                {"User-Agent": "makkah-pipeline"},
            )
            with urllib.request.urlopen(permintaan, timeout=100) as f:
                return json.load(f)
        except OSError as galat:
            print(alamat, galat)
    raise SystemExit("semua server Overpass gagal")


def simpan(data: dict, tujuan: Path, garis: tuple[str, ...] = ("highway",)) -> None:
    """Menulis unsur dengan satu baris per unsur. Way bertag di `garis` tidak dianggap luasan."""

    def titik(g):
        return [[round(p["lon"], 7), round(p["lat"], 7)] for p in g if p]

    hasil = []
    for e in sorted(data["elements"], key=lambda e: (e["type"], e["id"])):
        tag = {k: v for k, v in e.get("tags", {}).items() if k in TAG}
        butir = {"id": f"{e['type']}/{e['id']}", "tag": tag}
        if e["type"] == "node":
            butir["titik"] = titik([e])[0]
        elif e["type"] == "way":
            if any(g in tag for g in garis):
                butir["garis"] = titik(e["geometry"])
            else:
                butir["luar"] = [titik(e["geometry"])]
        else:
            for peran, kunci in (("outer", "luar"), ("inner", "dalam")):
                butir[kunci] = cincin(
                    [
                        titik(m["geometry"])
                        for m in e["members"]
                        if m.get("geometry") and (m["role"] or "outer") == peran
                    ]
                )
        hasil.append(butir)
    baris = ",\n".join(json.dumps(b, ensure_ascii=False, separators=(",", ":")) for b in hasil)
    kepala = {
        "sumber": "osm",
        "lisensi": "ODbL-1.0",
        "data_per": data["osm3s"]["timestamp_osm_base"],
    }
    teks = json.dumps(kepala)[:-1] + ',\n"unsur": [\n' + baris + "\n]}\n"
    json.loads(teks)
    tujuan.write_text(teks, encoding="utf-8", newline="\n")
    print(len(hasil), "unsur,", tujuan.stat().st_size, "byte")


if __name__ == "__main__":
    simpan(ambil(KUERI), TUJUAN)
