"""Mengunduh sumber data ke pipeline/raw/, mencatat hash, dan menolak sumber tanpa lisensi."""

import hashlib
import json
import shutil
import urllib.request
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

AKAR = Path(__file__).resolve().parent.parent
SISA_DISK_MINIMAL = 500_000_000


class Ditolak(Exception):
    """Sumber tidak boleh atau tidak bisa diambil."""


def baca(berkas: Path) -> dict:
    return json.loads(berkas.read_text(encoding="utf-8"))


def _pilih(data: dict, id_sumber: str) -> dict:
    sumber = next((s for s in data["sumber"] if s["id"] == id_sumber), None)
    if sumber is None:
        raise Ditolak(f'"{id_sumber}" tidak ada di data/sumber.json')
    if not sumber["dipakai"]:
        raise Ditolak(f'"{id_sumber}" tidak boleh dipakai. {sumber["catatan"]}')
    if not sumber["lisensi"].strip() or not sumber["atribusi"]:
        raise Ditolak(f'"{id_sumber}" belum punya lisensi atau atribusi')
    if not sumber["unduhan"]:
        raise Ditolak(f'"{id_sumber}" tidak diunduh langsung. {sumber["catatan"]}')
    return sumber


def _hash(berkas: Path) -> str:
    with berkas.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def _unduh(url: str, tujuan: Path) -> None:
    sementara = tujuan.with_name(tujuan.name + ".part")
    with urllib.request.urlopen(url, timeout=60) as jawaban:
        panjang = int(jawaban.headers.get("Content-Length") or 0)
        sisa = shutil.disk_usage(tujuan.parent).free - panjang
        if sisa < SISA_DISK_MINIMAL:
            raise Ditolak(
                f"ruang disk tidak cukup: {tujuan.name} butuh {panjang / 1e6:.0f} MB, "
                f"dan minimal {SISA_DISK_MINIMAL / 1e6:.0f} MB harus tersisa"
            )
        with sementara.open("wb") as f:
            shutil.copyfileobj(jawaban, f)
    ukuran = sementara.stat().st_size
    if panjang and ukuran != panjang:
        raise Ditolak(f"{tujuan.name} terpotong: {ukuran} dari {panjang} byte. Jalankan lagi")
    sementara.replace(tujuan)


def ambil(id_sumber: str, *, perbarui: bool = False, akar: Path = AKAR) -> list[Path]:
    """Berkas yang sudah ada dipakai ulang bila hash-nya cocok dengan catatan."""
    registri = akar / "data" / "sumber.json"
    data = baca(registri)
    sumber = _pilih(data, id_sumber)

    folder = akar / "pipeline" / "raw" / id_sumber
    folder.mkdir(parents=True, exist_ok=True)
    berkas = [folder / Path(urlparse(url).path).name for url in sumber["unduhan"]]
    for url, tujuan in zip(sumber["unduhan"], berkas, strict=True):
        if perbarui or not tujuan.exists():
            print(f"mengunduh {tujuan.name}")
            _unduh(url, tujuan)

    daftar_hash = [_hash(b) for b in berkas]
    gabungan = (
        daftar_hash[0]
        if len(daftar_hash) == 1
        else hashlib.sha256("\n".join(daftar_hash).encode()).hexdigest()
    )
    if sumber["sha256"] and sumber["sha256"] != gabungan and not perbarui:
        raise Ditolak(
            f'isi "{id_sumber}" berbeda dari sha256 yang tercatat. '
            "Hapus berkasnya bila rusak, atau pakai --perbarui bila sumbernya memang berubah"
        )
    if sumber["sha256"] != gabungan:
        sumber["sha256"] = gabungan
        sumber["tanggal_ambil"] = date.today().isoformat()
        registri.write_text(
            json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n"
        )
        print("data/sumber.json diperbarui. Jalankan juga: pnpm lisensi")
    print(f"{id_sumber}: {len(berkas)} berkas, sha256 {gabungan}")
    return berkas
