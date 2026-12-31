#!/bin/sh
# Collects the panels of all games. Run from this folder.
set -e
rm -rf www && mkdir -p www/lib www/img
cp src/index.html src/puzzle.html www/
cp ../admin.html www/ludo.html && cp ../lib/admin.js www/lib/ && cp ../img/icon.png www/img/ludo.png && cp src/puzzle.svg www/img/
cp src/login.js www/lib/
sed -i "s#</head>#<script src=\"lib/login.js\" defer></script></head>#" www/ludo.html www/puzzle.html
grep -q lib/login.js www/ludo.html && grep -q lib/login.js www/puzzle.html
npx esbuild src/app.js --bundle --minify --format=iife --outfile=www/lib/app.js
npx cap sync android
