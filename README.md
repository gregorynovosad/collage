# Collage Photo

A single-page collage editor: pick a layout template, drop in photos, pan/zoom/rotate each one, then export as PNG or JPG (including print-ready A4/A5 sizes).

![Collage Photo screenshot](screenshot.png)

Everything runs client-side in the browser (React + Babel loaded from a CDN, no build step, no backend). Photos never leave your machine — they're loaded as local blob URLs and export happens on a `<canvas>`.

Available in French and Japanese (switch with the FR / 日本語 toggle in the header — your choice is remembered across visits).

## Running it

Babel-standalone loads `app.jsx` via a `fetch`, and most browsers block that under `file://` (CORS). So don't just double-click `index.html` — serve the folder over `http://` instead.

```bash
./start-server.sh
```

Opens **http://localhost:8000** automatically and refreshes the browser whenever you edit `app.jsx`, `app.css`, or `index.html`. No install needed — it just runs `npx live-server` under the hood. Stop it with `Ctrl+C`.

<details>
<summary>Alternative: no live-reload (if <code>npx</code>/network isn't available)</summary>

```bash
# Python, no install needed
python3 -m http.server 8000
# or
npx serve -l 8000 .
```

Open **http://localhost:8000** — you'll need to refresh manually after each edit.
</details>

## Files

| File | Role |
|---|---|
| `start-server.sh` | Run this to serve the app with live-reload |
| `index.html` | Loads React/ReactDOM/Babel from a CDN and `app.jsx` |
| `app.jsx` | The whole app: templates, formats, state, canvas export |
| `app.css` | Small global reset + the export button's hover state |
| `favicon.svg` | Browser-tab icon |
| `screenshot.png` | Preview shown above |
