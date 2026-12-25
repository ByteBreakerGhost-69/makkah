"""Pintu masuk `pnpm data`. PRD berikutnya menambah isi `BAGIAN`."""

import argparse
import runpy
import sys

import fetch

BAGIAN = {"terrain": "terrain.build"}


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="pnpm data")
    perintah = parser.add_subparsers(dest="perintah", required=True)
    perintah.add_parser("daftar", help="tampilkan sumber data dan lisensinya")
    unduh = perintah.add_parser("fetch", help="unduh satu sumber ke pipeline/raw/")
    unduh.add_argument("id")
    unduh.add_argument("--perbarui", action="store_true", help="unduh ulang dan catat hash baru")
    bangun = perintah.add_parser("build", help="bangun ulang satu bagian pipeline")
    bangun.add_argument("bagian", choices=BAGIAN)
    pilihan = parser.parse_args(argv)

    if pilihan.perintah == "build":
        sys.argv = [BAGIAN[pilihan.bagian]]
        runpy.run_module(BAGIAN[pilihan.bagian], run_name="__main__")
        return
    if pilihan.perintah == "fetch":
        try:
            fetch.ambil(pilihan.id, perbarui=pilihan.perbarui)
        except (fetch.Ditolak, OSError) as galat:
            sys.exit(f"gagal: {galat}")
        return
    for sumber in fetch.baca(fetch.AKAR / "data" / "sumber.json")["sumber"]:
        tanda = "dipakai" if sumber["dipakai"] else "DILARANG"
        print(f"{sumber['id']:<26}{tanda:<10}{sumber['lisensi']}")


if __name__ == "__main__":
    main()
