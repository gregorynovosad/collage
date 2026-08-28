window.Collage = window.Collage || {};

(function (C) {
  /**
   * Each preset bundles a trim size with a concrete print mechanic, so the
   * UI never offers a combination that doesn't correspond to a real,
   * physical way of printing it on A4 paper.
   *
   * mechanic: 'sequential' (flat, one page per sheet, no folding) |
   *           'onesheet' (single A4 sheet, fold + center cut, no staple) |
   *           'imposed' (saddle-stitch booklet: fold + staple, duplex)
   *
   * imposition.folds records the physical fold order for 'imposed' presets;
   * the LAST fold is always the spine. For a6-booklet-a4 this is
   * [{axis:'y'}, {axis:'x'}] — fold the head (horizontal) crease first,
   * then the spine (vertical) crease last, so the spine ends up on the
   * left like a normal book and the head crease is the one that needs
   * trimming open (needsTrim/trimEdge).
   */
  var ZINE_PRESETS = {
    'a5-booklet-a4': {
      id: 'a5-booklet-a4', group: 'stapled',
      widthMm: 148, heightMm: 210, orientation: 'portrait',
      mechanic: 'imposed', sheet: { widthMm: 297, heightMm: 210 },
      imposition: { cols: 2, rows: 1, pagesPerSheet: 4, folds: [{ axis: 'x' }], duplexFlip: 'short', sided: 'duplex' },
      pageMultiple: 4, maxPages: Infinity, needsTrim: false,
    },
    'a5l-booklet-a4': {
      id: 'a5l-booklet-a4', group: 'stapled',
      widthMm: 210, heightMm: 148, orientation: 'landscape',
      mechanic: 'imposed', sheet: { widthMm: 210, heightMm: 297 },
      imposition: { cols: 1, rows: 2, pagesPerSheet: 4, folds: [{ axis: 'y' }], duplexFlip: 'short', sided: 'duplex' },
      pageMultiple: 4, maxPages: Infinity, needsTrim: false,
    },
    'a6-booklet-a4': {
      id: 'a6-booklet-a4', group: 'stapled',
      widthMm: 148, heightMm: 105, orientation: 'landscape',
      mechanic: 'imposed', sheet: { widthMm: 297, heightMm: 210 },
      imposition: { cols: 2, rows: 2, pagesPerSheet: 8, folds: [{ axis: 'y' }, { axis: 'x' }], duplexFlip: 'short', sided: 'duplex' },
      pageMultiple: 8, maxPages: Infinity, needsTrim: true, trimEdge: 'head',
    },
    'a4-onesheet-8p': {
      id: 'a4-onesheet-8p', group: 'onesheet',
      widthMm: 74.25, heightMm: 105, orientation: 'portrait',
      mechanic: 'onesheet', sheet: { widthMm: 297, heightMm: 210 },
      imposition: { cols: 4, rows: 2, pagesPerSheet: 8, folds: [], duplexFlip: null, sided: 'single' },
      pageMultiple: 8, maxPages: 8, needsTrim: false,
    },
    'a5-flat': {
      id: 'a5-flat', group: 'flat',
      widthMm: 148, heightMm: 210, orientation: 'portrait',
      mechanic: 'sequential', sheet: null, imposition: null,
      pageMultiple: 1, maxPages: Infinity, needsTrim: false,
    },
    'square-flat': {
      id: 'square-flat', group: 'flat',
      widthMm: 210, heightMm: 210, orientation: 'square',
      mechanic: 'sequential', sheet: null, imposition: null,
      pageMultiple: 1, maxPages: Infinity, needsTrim: false,
    },
    'custom-flat': {
      id: 'custom-flat', group: 'flat',
      widthMm: 148, heightMm: 210, orientation: 'portrait',
      mechanic: 'sequential', sheet: null, imposition: null,
      pageMultiple: 1, maxPages: Infinity, needsTrim: false, custom: true,
    },
  };

  C.ZINE_FORMATS = ZINE_PRESETS;

  C.ZINE_PRESET_GROUPS = [
    { key: 'stapled', ids: ['a5-booklet-a4', 'a5l-booklet-a4', 'a6-booklet-a4'] },
    { key: 'onesheet', ids: ['a4-onesheet-8p'] },
    { key: 'flat', ids: ['a5-flat', 'square-flat', 'custom-flat'] },
  ];

  /** Old format ids, kept resolvable so any hand-authored default still works. */
  var LEGACY_FORMAT_IDS = {
    'a5-booklet': 'a5-booklet-a4',
    'a4-fold': 'a4-onesheet-8p',
    square: 'square-flat',
    custom: 'custom-flat',
  };

  C.resolveZineFormat = function resolveZineFormat(format) {
    if (!format) return Object.assign({}, ZINE_PRESETS['a5-booklet-a4']);
    var id = LEGACY_FORMAT_IDS[format.id] || format.id;
    var preset = ZINE_PRESETS[id] || ZINE_PRESETS['a5-booklet-a4'];
    if (preset.custom) {
      return Object.assign({}, preset, {
        widthMm: C.clamp(Number(format.widthMm) || preset.widthMm, 50, 500),
        heightMm: C.clamp(Number(format.heightMm) || preset.heightMm, 50, 500),
      });
    }
    return Object.assign({}, preset);
  };

  C.mechanicFor = function mechanicFor(format) {
    return C.resolveZineFormat(format).mechanic;
  };

  C.isOnesheetFormat = function isOnesheetFormat(format) {
    return C.mechanicFor(format) === 'onesheet';
  };

  /** Classic one-sheet A4 fold has exactly 8 panels. */
  C.ONESHEET_MAX_PAGES = 8;

  C.maxPagesForFormat = function maxPagesForFormat(format) {
    return C.resolveZineFormat(format).maxPages;
  };

  C.pageMultipleFor = function pageMultipleFor(format) {
    return C.resolveZineFormat(format).pageMultiple || 1;
  };

  C.paddedPageCount = function paddedPageCount(n, format) {
    var mult = C.pageMultipleFor(format);
    if (mult <= 1) return n;
    return Math.max(mult, Math.ceil(n / mult) * mult);
  };

  C.sheetCountFor = function sheetCountFor(n, format) {
    var preset = C.resolveZineFormat(format);
    var pagesPerSheet = (preset.imposition && preset.imposition.pagesPerSheet) || preset.pageMultiple || 1;
    return C.paddedPageCount(n, format) / pagesPerSheet;
  };

  C.trimPagesToMax = function trimPagesToMax(pages, max) {
    if (!isFinite(max) || pages.length <= max) return pages;
    return pages.slice(0, max);
  };

  C.createTextElement = function createTextElement(opts) {
    opts = opts || {};
    return {
      id: opts.id || C.nextTextId(),
      role: opts.role || 'caption',
      content: opts.content != null ? opts.content : '',
      x: opts.x != null ? opts.x : 0.08,
      y: opts.y != null ? opts.y : 0.85,
      w: opts.w != null ? opts.w : 0.84,
      h: opts.h != null ? opts.h : 0.1,
      fontFamily: opts.fontFamily || 'Helvetica, Arial, sans-serif',
      fontSizePx: opts.fontSizePx != null ? opts.fontSizePx : 14,
      color: opts.color || '#222222',
      align: opts.align || 'center',
      weight: opts.weight || '400',
      rot: opts.rot != null ? opts.rot : 0,
    };
  };

  /** Default h-fraction keeps a sticker's own aspect ratio visually correct despite x/y/w/h being normalized against page width/height *separately*: physical_w = w * pageWidthMm, physical_h = physical_w / iconAspect, h_fraction = physical_h / pageHeightMm = w * (pageWidthMm/pageHeightMm) / iconAspect. */
  C.createStickerElement = function createStickerElement(opts) {
    opts = opts || {};
    var asset = C.getStickerAsset && C.getStickerAsset(opts.assetId);
    var iconAspect = (asset && asset.aspect) || 1;
    var pageAspect = (opts.pageWidthMm && opts.pageHeightMm) ? (opts.pageWidthMm / opts.pageHeightMm) : (148 / 210);
    var w = opts.w != null ? opts.w : 0.22;
    var h = opts.h != null ? opts.h : (w * pageAspect / iconAspect);
    return {
      id: opts.id || C.nextStickerId(),
      assetId: opts.assetId,
      x: opts.x != null ? opts.x : 0.4,
      y: opts.y != null ? opts.y : 0.4,
      w: w,
      h: h,
      rot: opts.rot != null ? opts.rot : 0,
      flipX: !!opts.flipX,
      color: opts.color != null ? opts.color : ((asset && asset.defaultColor) || null),
    };
  };

  C.createPage = function createPage(opts) {
    opts = opts || {};
    var page = {
      id: opts.id || C.nextPageId(),
      type: opts.type || 'content',
      layoutId: opts.layoutId || 'photo-caption',
      background: opts.background || '#ffffff',
      backgroundImageId: opts.backgroundImageId || null,
      images: opts.images ? Object.assign({}, opts.images) : {},
      texts: opts.texts ? opts.texts.map(function (t) { return Object.assign({}, t); }) : [],
      stickers: opts.stickers ? opts.stickers.map(function (s) { return Object.assign({}, s); }) : [],
    };
    if (opts.imageFrames) {
      page.imageFrames = Object.assign({}, opts.imageFrames);
    }
    return page;
  };

  C.duplicatePage = function duplicatePage(page) {
    var images = {};
    Object.keys(page.images || {}).forEach(function (k) {
      images[k] = Object.assign({}, page.images[k]);
    });
    var imageFrames = null;
    if (page.imageFrames) {
      imageFrames = {};
      Object.keys(page.imageFrames).forEach(function (k) {
        imageFrames[k] = Object.assign({}, page.imageFrames[k]);
      });
    }
    return C.createPage({
      type: page.type === 'cover' ? 'content' : page.type,
      layoutId: page.layoutId,
      background: page.background,
      backgroundImageId: page.backgroundImageId || null,
      images: images,
      imageFrames: imageFrames || undefined,
      texts: (page.texts || []).map(function (t) {
        return C.createTextElement(Object.assign({}, t, { id: C.nextTextId() }));
      }),
      stickers: (page.stickers || []).map(function (s) {
        return Object.assign({}, s, { id: C.nextStickerId() });
      }),
    });
  };

  /** Keep a photo frame on-page with a usable minimum size. */
  C.clampImageFrame = function clampImageFrame(frame) {
    var min = 0.05;
    var w = C.clamp(frame.w, min, 1);
    var h = C.clamp(frame.h, min, 1);
    return {
      x: C.clamp(frame.x, 0, 1 - w),
      y: C.clamp(frame.y, 0, 1 - h),
      w: w,
      h: h,
    };
  };

  C.reorderPages = function reorderPages(pages, fromIndex, toIndex) {
    if (fromIndex === toIndex) return pages.slice();
    var next = pages.slice();
    var item = next.splice(fromIndex, 1)[0];
    next.splice(toIndex, 0, item);
    return next;
  };

  /**
   * A spread photo bleeds across two facing pages (e.g. page 2 = left half,
   * page 3 = right half) so it reads as one continuous image once the
   * booklet is folded/stapled, even though each half prints on its own
   * separate page. Facing pairs follow standard book pagination: page 1
   * (the cover) is always alone; even pages are the left half of a spread
   * with the next (odd) page as the right half.
   */
  C.spreadPairFor = function spreadPairFor(pages, index) {
    if (index == null || index <= 0) return null;
    var pageNumber = index + 1;
    var role = pageNumber % 2 === 0 ? 'left' : 'right';
    var partnerIndex = role === 'left' ? index + 1 : index - 1;
    if (partnerIndex < 0 || partnerIndex >= pages.length) return null;
    return { role: role, partnerIndex: partnerIndex };
  };

  /** True if the page's layout is a single image slot whose EFFECTIVE geometry (after any per-slot frame override) still fills the whole trim area — the only shape a spread photo can occupy. */
  C.pageIsFullBleedSingle = function pageIsFullBleedSingle(page) {
    var layout = C.getZineLayout(page.layoutId);
    if (!layout || layout.imageSlots.length !== 1) return false;
    var raw = layout.imageSlots[0];
    var override = page.imageFrames && (page.imageFrames[0] || page.imageFrames['0']);
    var s = override ? Object.assign({}, raw, override) : raw;
    return s.x === 0 && s.y === 0 && s.w === 1 && s.h === 1;
  };

  /** Strips spread markers left dangling by page add/delete/reorder/format changes, so a "spread" always means a real, matching facing-page pair. */
  C.repairZineSpreads = function repairZineSpreads(pages, format) {
    return pages.map(function (p, idx) {
      var a = p.images && p.images[0];
      if (!a || !a.spread) return p;
      var pair = C.spreadPairFor(pages, idx);
      var partner = pair && pages[pair.partnerIndex];
      var partnerImg = partner && partner.images && partner.images[0];
      var valid = pair && pair.role === a.spread &&
        partnerImg && partnerImg.photoId === a.photoId &&
        partnerImg.spread === (a.spread === 'left' ? 'right' : 'left');
      if (valid) return p;
      var images = Object.assign({}, p.images);
      images[0] = Object.assign({}, a, { spread: null, panX: 0, panY: 0, zoom: 1, rot: 0 });
      return Object.assign({}, p, { images: images });
    });
  };

  C.createZineProject = function createZineProject(opts) {
    opts = opts || {};
    var format = C.resolveZineFormat(opts.format || { id: 'a5-booklet-a4' });
    return {
      title: opts.title || 'Photo Zine',
      format: format,
      styleId: opts.styleId || 'minimal',
      gapUnits: opts.gapUnits != null ? opts.gapUnits : 0,
      pages: opts.pages || [],
      export: Object.assign({
        marginMm: 0,
        bleedMm: 3,
      }, opts.export || {}),
    };
  };
})(window.Collage);
