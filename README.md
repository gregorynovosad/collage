# Collage Photo

A single-page collage editor: pick a layout template, drop in photos, pan/zoom/rotate each one, then export as PNG or JPG (including print-ready A4/A5 sizes). Also includes a **Photo Zine Maker** mode for multi-page mini zines with PDF export.

![Collage Photo screenshot](screenshot.png)

Everything runs client-side in the browser (React + Babel loaded from a CDN, no build step, no backend). Photos never leave your machine — they're loaded as local blob URLs and export happens on a `<canvas>` (or via jsPDF for zines).

Available in French and Japanese (switch with the FR / 日本語 toggle in the header — your choice is remembered across visits).

## Modes

Use the **Collage | Photo Zine** switch in the header:

| Mode | What it does |
|---|---|
| **Collage** | Single-page layout templates, pan/zoom/rotate, PNG/JPG export |
| **Photo Zine** | Same one-page chrome: layouts on the left, photos + page filmstrip, canvas, export PDF |

Zine style is **minimal** only for now. Formats: A5 booklet · **A4 pliage 8 pages** · Carré 21×21 cm · custom. Add photos, optionally **Remplir le zine** to auto-layout, then export.

PDF types (header select + Export): **Lecture** (reading order), **1 feuille A4** (foldable 8-page sheet), **Livret** (saddle-stitch imposed).

**Formats:** Livret A5 · **A4 pliage 8 pages** (edit panels sized for one-sheet fold; export prints one A4) · Carré 21×21 cm · custom.

**How many photos?** About **6–12** works best. Use Aperçu for booklet preview.
## Running it

Babel-standalone loads JSX via a `fetch`, and most browsers block that under `file://` (CORS). So don't just double-click `index.html` — serve the folder over `http://` instead.

```bash
./start-server.sh
```

Opens **http://localhost:8000** automatically and refreshes the browser whenever you edit files in the project. No install needed — it just runs `npx live-server` under the hood. Stop it with `Ctrl+C`.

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

| File / folder | Role |
|---|---|
| `start-server.sh` | Serve the app with live-reload |
| `index.html` | Loads React/Babel/jsPDF from CDN and app scripts |
| `js/boot.js` | Sequentially Babel-transforms and runs JSX modules |
| `app.jsx` | Shell: mode switch between Collage and Photo Zine |
| `app.css` | Global styles |
| `js/shared/` | Layouts, i18n, slot draw engine shared by both modes |
| `js/collage/` | Collage editor UI |
| `js/zine/` | Zine model, layouts, templates, auto-generate, PDF export, editor UI |
| `favicon.svg` | Browser-tab icon |
| `screenshot.png` | Preview shown above |
