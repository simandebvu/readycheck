#!/bin/sh
set -eu
repo=$(cd "${1:-../../../../public-repo}" && pwd)
out="$PWD/${2:-replay}"
tmp=$(mktemp -d)
shasum -a 256 -c SHA256SUMS
shasum -a 256 -c corrected.sha256
cp -R frozen "$tmp/"
chmod u+w "$tmp"/frozen/after/*.mjs
cp corrected/requirement-coverage.mjs corrected/ticket-draft.mjs "$tmp/frozen/after/"
(cd "$tmp" && shasum -a 256 frozen/*.* frozen/before/* frozen/after/* > SHA256SUMS && node frozen/run.mjs "$repo" "$out")
python3 frozen/verify.py "$out"
