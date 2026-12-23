#!/bin/bash
# Every project and process picture. ASSETS, DRAWN and BLENDER as in tools/bake/run.sh. all.sh <out dir> [samples]
set -uo pipefail; cd "$(dirname "$0")/../.."; O=$1; N=${2:-96}; B=("${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P)
one() { "${B[@]}" tools/stills/render.py -- "$1" "$2" "$O" "$N" > "$O/$1-${2%%,*}.log" 2>&1 && echo "ok $1 $2" || echo "FAILED $1 $2"; }
a() { for s in the-courtyard-flat monsoon-kitchen house-of-cane; do one $s main,detail,wide; one $s before; done; }
b() { for s in the-quiet-office terracotta-room builder-floor-no-2; do one $s main,detail,wide; one $s before; done; "${B[@]}" tools/stills/process.py -- visit,layout,materials,build,handover "$O" "$N" > "$O/process.log" 2>&1 && echo "ok process" || echo "FAILED process"; }
a & b & wait
