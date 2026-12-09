#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist
cp index.html app.js parser.js styles.css _headers dist/
cp -r vendor dist/
echo "dist hazır: $(du -sh dist | cut -f1)"
