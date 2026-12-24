"""Pintu masuk `pnpm data`. PRD-04 menambah `fetch`, PRD-07 dan seterusnya menambah `build`."""

import argparse
import json
from pathlib import Path

SUMBER = Path(__file__).resolve().parent.parent / "data" / "sumber.json"


def daftar_sumber() -> list[dict]:
    return json.loads(SUMBER.read_text(encoding="utf-8"))["sumber"]


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="pnpm data")
    perintah = parser.add_subparsers(dest="perintah", required=True)
    perintah.add_parser("daftar", help="tampilkan sumber data dan lisensinya")
    parser.parse_args(argv)

    for sumber in daftar_sumber():
        tanda = "dipakai" if sumber["dipakai"] else "DILARANG"
        print(f"{sumber['id']:<26}{tanda:<10}{sumber['lisensi']}")


if __name__ == "__main__":
    main()
