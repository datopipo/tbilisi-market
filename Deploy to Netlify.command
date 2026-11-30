#!/bin/bash
# Builds Tbilisi Market and publishes it to https://tbilisi-market.netlify.app
cd "$(dirname "$0")" || exit 1
echo "== Tbilisi Market → Netlify =="
echo
echo "1/2  Installing packages…"
npm install || { echo; echo "npm install failed. Copy the red text above and send it to Claude."; read -n 1 -s -r -p "Press any key to close"; exit 1; }
echo
echo "2/2  Building and publishing (1–3 minutes). If a browser opens, click Authorize."
npx -y netlify-cli deploy --build --prod
status=$?
echo
if [ $status -eq 0 ]; then
  echo "Done! Live at https://tbilisi-market.netlify.app"
else
  echo "Deploy failed. Copy the red text above and send it to Claude. The live site was not changed."
fi
read -n 1 -s -r -p "Press any key to close"
