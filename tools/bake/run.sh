#!/bin/bash
# Rebuilds the rooms: model, unwrap, bake, pack, compress.
#   ASSETS=<Poly Haven downloads: models/ and tex/> BLENDER=<Blender 4.5> TOKTX=<toktx> tools/bake/run.sh <work dir> [steps] [bake jobs]
# steps: m model, b bake, s seams only (part of b), p pack, e encode (all by default). SPP sets the samples per texel.
set -euo pipefail
cd "$(dirname "$0")/../.."; W=$1; STEPS=${2:-mbpe}; JOBS=${3:-floor,walls,living,solo,rug,plants,room_a,room_b,room_c,probes}
B=("${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P); mkdir -p "$W/light" "$W/pack" "$W/drawn"
[[ $STEPS == *m* ]] && { "${B[@]}" tools/bake/build.py -- "$W/scene.blend"; "${B[@]}" tools/bake/unwrap.py -- "$W/scene.blend"; }
[[ $STEPS == *b* ]] && SPP=${SPP:-400} "${B[@]}" tools/bake/bake.py -- "$W/scene.blend" "$W/light" "$JOBS"
[[ $STEPS == *b* || $STEPS == *s* ]] && "${B[@]}" tools/bake/mend.py -- "$W/scene.blend" "$W/light"
[[ $STEPS == *p* ]] && "${B[@]}" tools/bake/pack.py -- "$W/scene.blend" "$W/light" "$W/pack"
[[ $STEPS == *e* ]] && { "${B[@]}" tools/bake/textures.py -- "$W/drawn"; node tools/bake/encode.mjs "$W/pack" "$ASSETS/tex" "$W/drawn" "$ASSETS/models" public/room; }
exit 0
