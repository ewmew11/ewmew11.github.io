#!/usr/bin/env bash
# Collects the public files into _site/ and stamps every CSS/JS reference with a
# content hash (?v=…). A changed file gets a new URL, so browsers can never pair
# new HTML with an old cached stylesheet. (GitHub Pages caches files for 10 min.)
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site && mkdir _site
cp -r index.html 404.html styles.css tokens.css main.js fonts shots \
      logo.svg favicon.svg favicon-32.png apple-touch-icon.png icon-192.png icon-512.png \
      og.png site.webmanifest robots.txt sitemap.xml _site/

hash() { (sha256sum "$1" 2>/dev/null || shasum -a 256 "$1") | cut -c1-10; }
for f in tokens.css styles.css main.js fonts/fonts.css; do
  v=$(hash "_site/$f")
  for page in _site/index.html _site/404.html; do
    # Matches both relative ("styles.css") and root-relative ("/styles.css") references.
    perl -pi -e "s#\"(/?)\Q$f\E\"#\"\$1$f?v=$v\"#g" "$page"
  done
done
echo "Built _site/ with versioned assets"
