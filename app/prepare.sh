#!/bin/sh
# Copies the game into the app. Run from this folder.
set -e
mkdir -p www && cd .. && cp -r index.html version.json audio fonts img lib models app/www/ && cd app
rm -f www/lib/admin.js
npx esbuild src/app.js --bundle --minify --format=iife --outfile=www/lib/app.js
sed -i 's#<title>#<script src="lib/app.js"></script>\n<title>#' www/index.html
grep -q 'lib/app.js' www/index.html
[ -f google-services.json ] && cp google-services.json android/app/ || echo "google-services.json is missing: Google sign in will not work"
npx cap sync android
