#!/bin/bash
cd /tmp/site
echo "--- status"
git status --porcelain | head
echo "--- last commit files"
git show --stat --oneline HEAD | head -15
echo "--- tracked receipt?"
git ls-files mg-scrub/receipt.html mg-scrub/assets/receipt.js
