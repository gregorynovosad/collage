#!/usr/bin/env bash
# Serves this folder with live-reload so edits to app.jsx/app.css/index.html
# refresh the browser automatically. Requires only npx (Node.js).
set -e
cd "$(dirname "$0")"
exec npx --yes live-server --port=8000
