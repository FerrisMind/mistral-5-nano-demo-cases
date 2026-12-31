#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
CLANG="${CLANG:-clang}"
"$CLANG" --target=wasm32 -O3 -nostdlib \
  -Wl,--no-entry -Wl,--export-memory \
  -Wl,--export=clamp_index -Wl,--export=step_matching -Wl,--export=visible_count \
  -o gallery_core.wasm gallery_core.c
echo "built gallery_core.wasm"
