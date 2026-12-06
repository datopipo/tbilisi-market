#!/bin/bash
# Starts Tbilisi Market on this Mac at http://localhost:3000 and opens it in the browser.
cd "$(dirname "$0")" || exit 1
echo "== Tbilisi Market — local preview =="
if [ ! -d node_modules ]; then
  echo "Installing packages (first run only)…"
  npm install || { echo "npm install failed."; read -n 1 -s -r -p "Press any key to close"; exit 1; }
fi
# Open the browser once the server answers.
( for i in $(seq 1 60); do
    if curl -s -o /dev/null http://localhost:3000; then open "http://localhost:3000"; exit; fi
    sleep 1
  done ) &
echo "Starting… the site opens in your browser in a few seconds."
echo "Keep this window open while you look around. Close it (or press Ctrl+C) to stop."
npm run dev
