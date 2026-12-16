#!/bin/bash
set -eu
cd /tmp/site
rm -f status.sh
git add mg-scrub
git commit -q -m "mg-scrub: fix audit findings (track lookup, QR rendering, delivery code, delete/export, hardening)"
TOKEN="$(cat /home/sandbox/.vault/github-token-ecu-lms-app-site-83e340/password)"
git remote set-url origin "https://x-access-token:${TOKEN}@github.com/ecu-lms-app/ecu-lms-app.github.io.git"
git push origin main 2>&1 | tail -5
git remote set-url origin "https://github.com/ecu-lms-app/ecu-lms-app.github.io.git"
echo "--- pushed"
git log --oneline -1
