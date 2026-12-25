"""Mengambil tapak bangunan dan garis jalan Overture di kotak terrain. Dipakai ulang PRD-08.

Pakai: python -m buildings.extract [--perbarui]
"""

import argparse
import json
from pathlib import Path

import duckdb

from fetch import AKAR
from terrain.wilayah import batas_lon_lat

RILIS = "2026-12-16.0"
"""Overture hanya menyimpan rilis dua bulan terakhir, jadi berkas hasil di raw/ jangan dihapus."""
INDEKS = f"https://stac.overturemaps.org/{RILIS}/collections.parquet"
RAW = AKAR / "pipeline" / "raw" / "overture"
TEMA = {
    "bangunan": "theme=buildings/type=building",
    "bagian": "theme=buildings/type=building_part",
    "jalan": "theme=transportation/type=segment",
}
KOLOM = {
    "bangunan": """id, names.primary AS nama, class, subtype, height, num_floors, min_height,
        has_parts, roof_shape, roof_height, sources[1].dataset AS dataset""",
    "bagian": """id, building_id, height, num_floors, min_height, roof_shape, roof_height,
        sources[1].dataset AS dataset""",
    "jalan": """id, names.primary AS nama, class, subtype, road_flags,
        sources[1].dataset AS dataset""",
}


def berkas(tema: str) -> Path:
    return RAW / f"{tema}-{RILIS}.parquet"


def ambil(tema: str, *, perbarui: bool = False) -> Path:
    """Geometri disimpan sebagai WKB, bujur lintang WGS84. Urut menurut id supaya hasilnya tetap."""
    tujuan = berkas(tema)
    if tujuan.exists() and not perbarui:
        return tujuan
    RAW.mkdir(parents=True, exist_ok=True)
    jalur = TEMA[tema]
    barat, selatan, timur, utara = batas_lon_lat(100)
    sementara = tujuan.with_suffix(".part")
    db = duckdb.connect()
    db.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial")
    db.execute("SET s3_region='us-west-2'; SET threads=16")
    # Indeks STAC menyebut kotak tiap berkas, jadi ratusan berkas lain tidak perlu dibuka.
    daftar = db.execute(
        f"""SELECT assets.aws.alternate.s3.href FROM '{INDEKS}'
        WHERE collection = '{jalur.split("type=")[1]}'
          AND bbox.xmin <= {timur} AND bbox.xmax >= {barat}
          AND bbox.ymin <= {utara} AND bbox.ymax >= {selatan}"""
    ).fetchall()
    if not daftar:
        raise RuntimeError(f"rilis {RILIS} tidak punya berkas {jalur} untuk Makkah")
    db.execute(
        f"""COPY (
            SELECT {KOLOM[tema]}, ST_AsWKB(geometry)::BLOB AS wkb
            FROM read_parquet({[baris[0] for baris in daftar]})
            WHERE bbox.xmin <= {timur} AND bbox.xmax >= {barat}
              AND bbox.ymin <= {utara} AND bbox.ymax >= {selatan}
            ORDER BY id
        ) TO '{sementara.as_posix()}' (FORMAT parquet, COMPRESSION zstd)"""
    )
    sementara.replace(tujuan)
    return tujuan


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("tema", nargs="*", default=list(TEMA))
    parser.add_argument("--perbarui", action="store_true")
    pilihan = parser.parse_args()
    for tema in pilihan.tema:
        hasil = ambil(tema, perbarui=pilihan.perbarui)
        per_dataset = duckdb.sql(
            f"SELECT dataset, count(*) FROM '{hasil.as_posix()}' GROUP BY 1 ORDER BY 2 DESC"
        ).fetchall()
        print(tema, hasil.stat().st_size, json.dumps(dict(per_dataset)))


if __name__ == "__main__":
    main()
