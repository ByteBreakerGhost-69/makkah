#!/usr/bin/env bash
# Membangun landmark dari denah sampai tileset. Pakai: pipeline/landmarks/jalankan.sh [nama ...]
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BLENDER:=/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
uv run python -m landmarks.denah > /dev/null
uv run python -m landmarks.denah_masyair > /dev/null
"$BLENDER" --background --factory-startup --python-exit-code 1 --python landmarks/build.py -- "$@" 2>&1 | grep -E "^LANDMARK|Error|  File|: [0-9.]+ s$"
uv run python -m landmarks.tileset
node ../scripts/kemas.ts landmark
