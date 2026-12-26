"""Bentuk kasar Haram dan Abraj untuk dilihat dari jauh. Selalu dimuat lebih dulu."""

import math

from kit import unsur
from kit.mesh import Susunan
from landmarks import abraj
from landmarks.dasar import DENAH, bersihkan, dinding, ekspor, pelat
from ukuran import ukuran


def prisma(
    s: Susunan, bentuk: dict, z0: float, z1: float, bahan: str, atap: str = "marmer"
) -> None:
    dinding(s, bentuk["luar"], z0, z1, bahan)
    for d in bentuk["dalam"]:
        dinding(s, d, z0, z1, bahan)
    pelat(s, bentuk, z1, atap)


def bangun() -> dict:
    bersihkan()
    s = Susunan()
    k = DENAH["kaaba"]["sudut"]
    kotak = {"luar": [k[n] for n in ("hajar_aswad", "iraqi", "syami", "yamani")], "dalam": []}
    # Nomor sisi 900 mematikan pola kain yang tidak terlihat dari jauh.
    prisma(s, kotak, 0, ukuran("kaaba.tinggi"), "batu-hitam", "marmer")
    prisma(s, DENAH["mataf"], 0, 21, "marmer-abu")
    prisma(s, DENAH["masaa"], 0, 30, "marmer-abu")
    prisma(s, DENAH["perluasan"], 0, 35.5, "marmer-abu")
    for b in DENAH["bagian_haram"]:
        if b["id"] == "way/967545704":
            prisma(s, b, 35.5, b["atas"], "marmer-abu")
        elif b["atap"] in ("dome", "pyramidal") and b["luas"] > 120:
            c = abraj.rata(b["luar"])
            r = math.sqrt(b["luas"] / math.pi)
            s.putar(
                [
                    (rr, b["bawah"] + h)
                    for rr, h in unsur.profil_kubah(r, b["atas"] - b["bawah"], 3)
                ],
                8,
                "plester",
                pusat=c,
            )
    lubang = DENAH["mataf"]["dalam"][0]
    pelat(s, {"luar": lubang, "dalam": []}, 0.0, "lantai-mataf")
    r = DENAH["riwaq"]
    cincin = [*r["dalam"], *reversed(r["luar"])]
    luas = sum(
        a[0] * b[1] - b[0] * a[1] for a, b in zip(cincin, cincin[1:] + cincin[:1], strict=True)
    )
    prisma(
        s,
        {"luar": cincin if luas > 0 else cincin[::-1], "dalam": []},
        0,
        7.4,
        "batu-krem",
        "plester",
    )
    for p in DENAH["pelataran"]:
        pelat(s, p, -0.01, "lantai")
    for m in DENAH["menara"]:
        t = m["tinggi"]
        s.putar(
            [(5, 0), (4.6, t * 0.4), (3.4, t * 0.42), (3, t * 0.8), (1.6, t * 0.86), (0, t)],
            6,
            "marmer-abu",
            pusat=m["pusat"],
            halus=False,
        )
    s.objek("massa")
    a = Susunan()
    bagian = DENAH["bagian_abraj"]
    abraj.menara_jam(a, [b for b in bagian if b["luas"] > 300])
    for b in bagian:
        kunci = next((n for n in abraj.MENARA if n in b["nama"]), None)
        if kunci:
            abraj.blok(a, b, b["bawah"], ukuran(abraj.MENARA[kunci]), "hotel")
        elif b["bawah"] < 1 and b["luas"] > 2000:
            abraj.blok(a, b, 0, b["atas"], "hotel")
    a.objek("massa-abraj")
    return ekspor("massa")
