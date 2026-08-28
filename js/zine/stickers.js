window.Collage = window.Collage || {};

(function (C) {
  /**
   * Bundled sticker/graphics catalog for the zine page's decoration layer.
   * Each asset's `markup` is a complete inline <svg>; `aspect` is the icon's
   * own visual width/height ratio (used to keep placed stickers undistorted
   * on non-square pages — see C.createStickerElement in model.js). Tintable
   * assets use the literal placeholder string "currentColor" on every fill/
   * stroke that should recolor; C.stickerMarkup() bakes in the real hex.
   *
   * No <defs>/id-referencing constructs (clipPath, pattern, gradient via
   * url(#id)) are used anywhere here — this markup gets duplicated verbatim
   * into the DOM once per placed sticker, and duplicate ids would be fragile.
   */
  var SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="none" viewBox="';

  C.STICKER_CATALOG = [
    {
      category: 'marks',
      assets: [
        {
          id: 'heart-solid', aspect: 1, tintable: true, defaultColor: '#e0483e',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M50,88 C22,66 6,46 6,28 C6,12 20,4 34,10 C42,13 47,20 50,26 C53,19 59,12 68,10 C82,5 95,14 95,29 C95,48 78,67 50,88 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'heart-outline-sketchy', aspect: 1, tintable: true, defaultColor: '#e0483e',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M50,86 C24,65 8,46 8,29 C8,14 21,6 34,12 C42,15 46,21 50,27 C54,20 59,14 67,12 C81,7 93,15 93,30 C93,48 77,66 50,86 Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M49,82 C27,64 13,48 12,33 C11,20 22,13 33,17 C40,20 44,24 48,29 C52,23 57,18 65,16 C77,12 88,19 89,32 C90,47 75,63 49,82 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/>' +
            '</svg>',
        },
        {
          id: 'star-4pt', aspect: 1, tintable: true, defaultColor: '#f4c542',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M50,4 L58,42 L96,50 L58,58 L50,96 L42,58 L4,50 L42,42 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'star-5pt-solid', aspect: 1, tintable: true, defaultColor: '#f4c542',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M48,5 L60,37 L94,36 L64,59 L80,93 L49,71 L19,90 L35,57 L6,39 L38,36 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'arrow-curved', aspect: 1, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M10,72 C28,78 52,68 72,36" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="M72,36 L57,34 M72,36 L68,52" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>',
        },
        {
          id: 'banner-ribbon', aspect: 2.2, tintable: true, defaultColor: '#4a5fd1',
          markup: SVG_OPEN + '0 0 220 100">' +
            '<path d="M0,22 L14,30 L14,70 L0,78 L14,50 Z" fill="currentColor" opacity="0.6"/>' +
            '<path d="M14,30 L206,30 L206,70 L14,70 L28,50 Z" fill="currentColor"/>' +
            '</svg>',
        },
      ],
    },
    {
      category: 'tape',
      assets: [
        {
          id: 'washi-tape-strip', aspect: 3.2, tintable: false,
          markup: SVG_OPEN + '0 0 320 100">' +
            '<path d="M0,12 L20,8 L40,14 L60,7 L80,13 L100,8 L120,14 L140,9 L160,13 L180,8 L200,14 L220,9 L240,13 L260,8 L280,14 L300,9 L320,12 L320,88 L300,92 L280,86 L260,93 L240,87 L220,92 L200,86 L180,93 L160,88 L140,92 L120,86 L100,93 L80,87 L60,92 L40,86 L20,93 L0,88 Z" fill="#eecda3"/>' +
            '<g stroke="#ffffff" stroke-opacity="0.55" stroke-width="10">' +
            '<line x1="-30" y1="-10" x2="20" y2="110"/><line x1="10" y1="-10" x2="60" y2="110"/><line x1="50" y1="-10" x2="100" y2="110"/><line x1="90" y1="-10" x2="140" y2="110"/><line x1="130" y1="-10" x2="180" y2="110"/><line x1="170" y1="-10" x2="220" y2="110"/><line x1="210" y1="-10" x2="260" y2="110"/><line x1="250" y1="-10" x2="300" y2="110"/><line x1="290" y1="-10" x2="340" y2="110"/>' +
            '</g></svg>',
        },
        {
          id: 'washi-tape-strip-dot', aspect: 3.2, tintable: false,
          markup: SVG_OPEN + '0 0 320 100">' +
            '<path d="M0,12 L20,8 L40,14 L60,7 L80,13 L100,8 L120,14 L140,9 L160,13 L180,8 L200,14 L220,9 L240,13 L260,8 L280,14 L300,9 L320,12 L320,88 L300,92 L280,86 L260,93 L240,87 L220,92 L200,86 L180,93 L160,88 L140,92 L120,86 L100,93 L80,87 L60,92 L40,86 L20,93 L0,88 Z" fill="#cfe3f2"/>' +
            '<g fill="#ffffff" fill-opacity="0.7">' +
            '<circle cx="20" cy="30" r="7"/><circle cx="60" cy="65" r="7"/><circle cx="100" cy="30" r="7"/><circle cx="140" cy="65" r="7"/><circle cx="180" cy="30" r="7"/><circle cx="220" cy="65" r="7"/><circle cx="260" cy="30" r="7"/><circle cx="300" cy="65" r="7"/>' +
            '</g></svg>',
        },
        {
          id: 'tape-x-crossed', aspect: 1, tintable: true, defaultColor: '#c9a86a',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<g transform="rotate(-40 50 50)"><rect x="-20" y="40" width="140" height="20" rx="3" fill="currentColor" opacity="0.85"/></g>' +
            '<g transform="rotate(40 50 50)"><rect x="-20" y="40" width="140" height="20" rx="3" fill="currentColor" opacity="0.7"/></g>' +
            '</svg>',
        },
        {
          id: 'photo-corner', aspect: 1, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M0,0 L62,0 C40,10 10,40 0,62 Z" fill="currentColor"/>' +
            '<path d="M6,6 C24,10 34,20 40,32" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>' +
            '</svg>',
        },
        {
          id: 'film-frame-ticks', aspect: 3, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 300 100">' +
            '<g fill="currentColor">' +
            '<rect x="10" y="8" width="10" height="10"/><rect x="34" y="8" width="10" height="10"/><rect x="58" y="8" width="10" height="10"/><rect x="82" y="8" width="10" height="10"/><rect x="106" y="8" width="10" height="10"/><rect x="130" y="8" width="10" height="10"/><rect x="154" y="8" width="10" height="10"/><rect x="178" y="8" width="10" height="10"/><rect x="202" y="8" width="10" height="10"/><rect x="226" y="8" width="10" height="10"/><rect x="250" y="8" width="10" height="10"/><rect x="274" y="8" width="10" height="10"/>' +
            '<rect x="10" y="82" width="10" height="10"/><rect x="34" y="82" width="10" height="10"/><rect x="58" y="82" width="10" height="10"/><rect x="82" y="82" width="10" height="10"/><rect x="106" y="82" width="10" height="10"/><rect x="130" y="82" width="10" height="10"/><rect x="154" y="82" width="10" height="10"/><rect x="178" y="82" width="10" height="10"/><rect x="202" y="82" width="10" height="10"/><rect x="226" y="82" width="10" height="10"/><rect x="250" y="82" width="10" height="10"/><rect x="274" y="82" width="10" height="10"/>' +
            '</g>' +
            '<line x1="100" y1="25" x2="100" y2="75" stroke="currentColor" stroke-width="2" opacity="0.55"/>' +
            '<line x1="200" y1="25" x2="200" y2="75" stroke="currentColor" stroke-width="2" opacity="0.55"/>' +
            '</svg>',
        },
      ],
    },
    {
      category: 'stamps',
      assets: [
        {
          id: 'postmark-circle', aspect: 1, tintable: true, defaultColor: '#0056a7',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="4"/>' +
            '<circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" opacity="0.7"/>' +
            '<g stroke="currentColor" stroke-width="4" stroke-linecap="round">' +
            '<line x1="90" y1="50" x2="98" y2="50"/><line x1="78.3" y1="78.3" x2="83.9" y2="83.9"/><line x1="50" y1="90" x2="50" y2="98"/><line x1="21.7" y1="78.3" x2="16.1" y2="83.9"/><line x1="10" y1="50" x2="2" y2="50"/><line x1="21.7" y1="21.7" x2="16.1" y2="16.1"/><line x1="50" y1="10" x2="50" y2="2"/><line x1="78.3" y1="21.7" x2="83.9" y2="16.1"/>' +
            '</g></svg>',
        },
        {
          id: 'badge-star-circle', aspect: 1, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="5"/>' +
            '<path d="M50,24 L56.5,41.1 L75,42 L60.5,53.4 L65,71 L50,61 L35,71 L39.5,53.4 L25,42 L43.5,41.1 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'badge-number-blank', aspect: 1, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="6 6"/>' +
            '<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="5"/>' +
            '<circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="2" opacity="0.5"/>' +
            '</svg>',
        },
        {
          id: 'ticket-stub', aspect: 1.78, tintable: true, defaultColor: '#d13f8f',
          markup: SVG_OPEN + '0 0 160 90">' +
            '<path d="M10,10 H150 V38 L142,45 L150,52 V80 H10 V52 L18,45 L10,38 Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
            '<line x1="120" y1="10" x2="120" y2="80" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>' +
            '</svg>',
        },
        {
          id: 'wax-seal', aspect: 1, tintable: true, defaultColor: '#a94e34',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<g fill="currentColor">' +
            '<circle cx="50" cy="50" r="34"/>' +
            '<circle cx="84" cy="50" r="10"/><circle cx="79.4" cy="67" r="10"/><circle cx="67" cy="79.4" r="10"/><circle cx="50" cy="84" r="10"/><circle cx="33" cy="79.4" r="10"/><circle cx="20.6" cy="67" r="10"/><circle cx="16" cy="50" r="10"/><circle cx="20.6" cy="33" r="10"/><circle cx="33" cy="20.6" r="10"/><circle cx="50" cy="16" r="10"/><circle cx="67" cy="20.6" r="10"/><circle cx="79.4" cy="33" r="10"/>' +
            '</g>' +
            '<path d="M50,36 L60,50 L50,64 L40,50 Z" fill="#ffffff" opacity="0.85"/>' +
            '</svg>',
        },
      ],
    },
    {
      category: 'handdrawn',
      assets: [
        {
          id: 'scribble-underline', aspect: 5, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 300 60">' +
            '<path d="M10,40 Q30,10 50,35 T90,30 T130,38 T170,25 T210,36 T250,28 T290,34" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>' +
            '</svg>',
        },
        {
          id: 'wavy-line', aspect: 7.5, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 300 40">' +
            '<path d="M0,20 C25,0 50,40 75,20 C100,0 125,40 150,20 C175,0 200,40 225,20 C250,0 275,40 300,20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
            '</svg>',
        },
        {
          id: 'speech-bubble', aspect: 1.2, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 120 100">' +
            '<rect x="10" y="10" width="100" height="64" rx="22" fill="none" stroke="currentColor" stroke-width="5"/>' +
            '<path d="M32,72 L20,94 L46,74" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>' +
            '</svg>',
        },
        {
          id: 'doodle-circle', aspect: 1, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M50,10 C75,10 90,28 90,50 C90,74 70,92 46,90 C22,88 8,68 10,46 C12,26 28,12 50,12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>' +
            '</svg>',
        },
        {
          id: 'doodle-arrow-straight', aspect: 1.67, tintable: true, defaultColor: '#111111',
          markup: SVG_OPEN + '0 0 100 60">' +
            '<path d="M6,32 C30,26 55,34 86,30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="M86,30 L68,18 M86,30 L68,44" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>',
        },
        {
          id: 'exclamation-burst', aspect: 1, tintable: true, defaultColor: '#e0483e',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M50,10 L47,48 L53,48 Z" fill="currentColor"/>' +
            '<circle cx="50" cy="66" r="7" fill="currentColor"/>' +
            '<g stroke="currentColor" stroke-width="4" stroke-linecap="round">' +
            '<line x1="20" y1="20" x2="12" y2="10"/><line x1="80" y1="20" x2="88" y2="10"/><line x1="15" y1="45" x2="4" y2="42"/><line x1="85" y1="45" x2="96" y2="42"/>' +
            '</g></svg>',
        },
      ],
    },
    {
      category: 'graffiti',
      assets: [
        {
          id: 'spray-splat', aspect: 1, tintable: true, defaultColor: '#3fa66a',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M30,20 C10,25 5,45 15,55 C5,60 8,80 25,82 C35,95 60,92 65,80 C85,85 95,65 82,52 C92,40 80,18 62,22 C55,8 35,8 30,20 Z" fill="currentColor"/>' +
            '<circle cx="88" cy="30" r="5" fill="currentColor"/><circle cx="8" cy="70" r="4" fill="currentColor"/><circle cx="95" cy="75" r="3" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'paint-drip', aspect: 0.8, tintable: true, defaultColor: '#0d0d0d',
          markup: SVG_OPEN + '0 0 80 100">' +
            '<path d="M40,10 C60,10 68,28 62,42 C58,52 50,50 46,58 C50,64 56,70 52,80 C48,90 36,90 34,78 C32,70 38,64 40,56 C34,50 22,50 18,38 C12,24 22,10 40,10 Z" fill="currentColor"/>' +
            '<path d="M20,55 C16,62 12,72 18,78 C24,82 28,74 24,66 C22,62 21,58 20,55 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'comic-burst-pow', aspect: 1, tintable: true, defaultColor: '#ef8632',
          markup: SVG_OPEN + '0 0 100 100">' +
            '<path d="M96,50 L74,60 L82.5,82.5 L60,74 L50,96 L40,74 L17.5,82.5 L26,60 L4,50 L26,40 L17.5,17.5 L40,26 L50,4 L60,26 L82.5,17.5 L74,40 Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>' +
            '</svg>',
        },
        {
          id: 'tag-swipe', aspect: 2.33, tintable: true, defaultColor: '#d13f8f',
          markup: SVG_OPEN + '0 0 140 60">' +
            '<path d="M4,50 C30,10 60,5 90,15 C110,22 125,18 136,8 L128,20 C112,32 92,30 70,26 C45,22 22,32 4,50 Z" fill="currentColor"/>' +
            '</svg>',
        },
        {
          id: 'crown-tag', aspect: 1.43, tintable: true, defaultColor: '#0d0d0d',
          markup: SVG_OPEN + '0 0 100 70">' +
            '<rect x="15" y="50" width="70" height="14" fill="currentColor"/>' +
            '<path d="M15,50 L15,30 L30,42 L50,15 L70,42 L85,30 L85,50 Z" fill="currentColor"/>' +
            '<g fill="currentColor"><circle cx="15" cy="26" r="5"/><circle cx="50" cy="10" r="6"/><circle cx="85" cy="26" r="5"/></g>' +
            '</svg>',
        },
      ],
    },
  ];

  C.STICKER_CATEGORY_ORDER = ['marks', 'tape', 'stamps', 'handdrawn', 'graffiti'];

  var byId = null;
  function index() {
    if (!byId) {
      byId = {};
      C.STICKER_CATALOG.forEach(function (cat) {
        cat.assets.forEach(function (a) { byId[a.id] = a; });
      });
    }
    return byId;
  }
  C.getStickerAsset = function getStickerAsset(id) { return index()[id] || null; };

  /**
   * Bakes a real hex color into the "currentColor" placeholder — used
   * identically by the on-screen React render (dangerouslySetInnerHTML) and
   * by the PDF/preview export path (a decoded <img> from a data-URI has no
   * DOM/CSS color context, so relying on CSS currentColor inheritance would
   * only work on screen). Non-tintable assets are returned unchanged.
   */
  C.stickerMarkup = function stickerMarkup(asset, color) {
    if (!asset) return '';
    if (!asset.tintable) return asset.markup;
    var c = color || asset.defaultColor || '#111111';
    return asset.markup.split('currentColor').join(c);
  };

  C.stickerDataUri = function stickerDataUri(asset, color) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(C.stickerMarkup(asset, color));
  };

  // Cache decoded <img> elements per assetId+color so repeated PDF pages /
  // preview panels don't re-decode the same small SVG dozens of times.
  var imgCache = {};
  C.loadStickerImage = function loadStickerImage(asset, color) {
    var key = asset.id + '|' + (color || asset.defaultColor || '');
    if (!imgCache[key]) imgCache[key] = C.loadImage(C.stickerDataUri(asset, color));
    return imgCache[key];
  };
})(window.Collage);
