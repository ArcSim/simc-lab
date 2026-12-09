#!/bin/sh
# Builds SimulationCraft to WebAssembly (pthreads) for SimC Lab.
# sh build/build_wasm.sh <simc source folder> <output folder>
# Needs Emscripten (emcmake on PATH), CMake and Ninja.
set -e
SRC=${1:?simc source folder}
OUT=${2:?output folder}
emcmake cmake -S "$SRC" -B "$OUT" -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_GUI=OFF -DBUILD_TESTING=OFF \
  -DSC_NO_THREADING=OFF -DSC_NO_NETWORKING=ON \
  -DCMAKE_CXX_FLAGS="-fwasm-exceptions -pthread" \
  -DCMAKE_EXE_LINKER_FLAGS="-fwasm-exceptions -pthread -sPTHREAD_POOL_SIZE=Math.min(navigator.hardwareConcurrency+4,40) -sDEFAULT_PTHREAD_STACK_SIZE=2MB -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=256MB -sMAXIMUM_MEMORY=4GB -sSTACK_SIZE=8MB -sMODULARIZE=1 -sEXPORT_NAME=createSimc -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sEXPORTED_RUNTIME_METHODS=callMain,FS -sENVIRONMENT=web,worker,node -sFORCE_FILESYSTEM=1"
ninja -C "$OUT" simc
# make_dist.mjs labels the page with the engine commit.
if git -C "$SRC" rev-parse HEAD > "$OUT/SIMC_COMMIT" 2>/dev/null; then :; elif [ -f "$SRC/SIMC_COMMIT" ]; then cp "$SRC/SIMC_COMMIT" "$OUT/SIMC_COMMIT"; else echo unknown > "$OUT/SIMC_COMMIT"; fi
echo "built $(cat "$OUT/SIMC_COMMIT") into $OUT"
