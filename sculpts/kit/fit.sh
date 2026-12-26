#!/bin/bash
# fit.sh NAME [GAME]: glb/NAME.glb + kit/cfg/NAME.py -> out/NAME/{body.bin,colour.webp,normal.webp,rough.webp}. GAME: the game's folder (../wickdelve), for its own three.js and coarse.js
set -e; cd "$(dirname "$0")/.."; G=${2:-../wickdelve}; mkdir -p kit/n; cp "$G/three.module.min.js" "$G/coarse.js" kit/n/; [ -f "$G/soon.js" ] && cp "$G/soon.js" kit/n/; echo '{"type":"module"}' > kit/n/package.json
python3 kit/mon.py "$1"; node kit/pack2.mjs "out/$1/" "out/$1/body.bin"
cwebp -quiet -m 6 -q ${Q1:-80} "out/$1/colour.png" -o "out/$1/colour.webp"; cwebp -quiet -m 6 -q ${Q2:-82} "out/$1/normal.png" -o "out/$1/normal.webp"; cwebp -quiet -m 6 -q 75 "out/$1/rough.png" -o "out/$1/rough.webp"; rm -f "out/$1"/*.raw "out/$1"/*.png "out/$1/head.json"; ls -l "out/$1"
