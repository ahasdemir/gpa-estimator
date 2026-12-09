#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# İçerik özeti: dosya adlarına gömülür, böylece her deploy yeni URL üretir ve
# tarayıcı/CDN eski app.js veya parser.js'i servis edemez.
H=$(cat index.html app.js parser.js styles.css | sha256sum | cut -c1-10)

rm -rf dist && mkdir -p dist
cp _headers dist/
cp index.html "dist/index.html"
cp app.js "dist/app.$H.js"
cp parser.js "dist/parser.$H.js"
cp styles.css "dist/styles.$H.css"
cp -r vendor dist/

python3 - "$H" <<'PY'
import sys
from pathlib import Path

h = sys.argv[1]
idx = Path("dist/index.html")
s = idx.read_text(encoding="utf-8")
s = s.replace("./app.js", f"./app.{h}.js").replace("./styles.css", f"./styles.{h}.css")
idx.write_text(s, encoding="utf-8")

app = Path(f"dist/app.{h}.js")
a = app.read_text(encoding="utf-8")
a = a.replace("'./parser.js'", f"'./parser.{h}.js'")
app.write_text(a, encoding="utf-8")
PY

echo "dist hazır: $(du -sh dist | cut -f1) (build $H)"
