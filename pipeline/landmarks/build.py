"""Membangun landmark di Blender.

blender --background --factory-startup --python-exit-code 1 --python landmarks/build.py -- [nama ...]
"""

import importlib
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from landmarks import dasar

BAGIAN = {
    "kaaba": "landmarks.kaaba",
    "haram": "landmarks.haram",
    "menara": "landmarks.menara",
    "abraj": "landmarks.abraj",
    "massa": "landmarks.massa",
    "masyair": "landmarks.masyair",
    "pemanas": "landmarks.pemanas",
}

pilihan = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
catatan_berkas = dasar.KELUAR / "catatan.json"
catatan = json.loads(catatan_berkas.read_text()) if catatan_berkas.exists() else {}
for nama, modul in BAGIAN.items():
    if pilihan and nama not in pilihan:
        continue
    mulai = time.perf_counter()
    hasil = importlib.import_module(modul).bangun()
    for h in hasil if isinstance(hasil, list) else [hasil]:
        catatan[h["nama"]] = h
    print(f"{nama}: {time.perf_counter() - mulai:.1f} s", flush=True)
catatan_berkas.write_text(json.dumps(catatan, indent=2) + "\n", encoding="utf-8")
