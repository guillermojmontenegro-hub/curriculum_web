#!/usr/bin/env bash
# Compila el simulador de líquidos (wasm-src/liquid-sim.ts) a
# wasm/wasm-background.wasm con AssemblyScript.
#
# Requisitos: node + npm. La primera corrida hace `npm install` en wasm-src/.
# Después de compilar, correr `blood run` para que el generador copie
# wasm/ a out/wasm/.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"

cd "$ROOT/wasm-src"
if [ ! -d node_modules ]; then
  echo "build-wasm: instalando assemblyscript en wasm-src/..." >&2
  npm install --no-audit --no-fund
fi

mkdir -p "$ROOT/wasm"
npx asc liquid-sim.ts \
  --outFile "$ROOT/wasm/wasm-background.wasm" \
  -O \
  --runtime minimal

echo "build-wasm: ok → wasm/wasm-background.wasm ($(wc -c < "$ROOT/wasm/wasm-background.wasm") bytes)"