#!/usr/bin/env bash
# Serves this folder with live-reload so edits refresh the browser.
# Watches app.jsx, app.css, index.html, and js/**. Requires npx (Node.js).
set -e
cd "$(dirname "$0")"
exec npx --yes live-server --port=8000
