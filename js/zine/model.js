window.Collage = window.Collage || {};

(function (C) {
  var ZINE_FORMATS = {
    'a5-booklet': { id: 'a5-booklet', widthMm: 148, heightMm: 210 },
    square: { id: 'square', widthMm: 210, heightMm: 210 },
    // One A4 landscape sheet → 8 panels (297/4 × 210/2 mm). Export locks to onesheet PDF.
    'a4-fold': { id: 'a4-fold', widthMm: 74.25, heightMm: 105, onesheet: true },
  };

  C.ZINE_FORMATS = ZINE_FORMATS;

  C.resolveZineFormat = function resolveZineFormat(format) {
    if (!format) return Object.assign({}, ZINE_FORMATS['a5-booklet']);
    if (format.id === 'custom') {
      return {
        id: 'custom',
        widthMm: Math.max(50, Number(format.widthMm) || 148),
        heightMm: Math.max(50, Number(format.heightMm) || 210),
      };
    }
    var preset = ZINE_FORMATS[format.id] || ZINE_FORMATS['a5-booklet'];
    return Object.assign({}, preset);
  };

  C.isOnesheetFormat = function isOnesheetFormat(format) {
    var f = C.resolveZineFormat(format);
    return !!(f && (f.id === 'a4-fold' || f.onesheet));
  };

  /** Classic one-sheet A4 fold has exactly 8 panels. */
  C.ONESHEET_MAX_PAGES = 8;

  C.maxPagesForFormat = function maxPagesForFormat(format) {
    return C.isOnesheetFormat(format) ? C.ONESHEET_MAX_PAGES : Infinity;
  };

  /** True when editing/exporting a foldable one-sheet A4 zine. */
  C.isOnesheetMode = function isOnesheetMode(format, pdfType) {
    return C.isOnesheetFormat(format) || pdfType === 'onesheet';
  };

  C.effectiveMaxPages = function effectiveMaxPages(format, pdfType) {
    return C.isOnesheetMode(format, pdfType) ? C.ONESHEET_MAX_PAGES : Infinity;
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
    };
  };

  C.createPage = function createPage(opts) {
    opts = opts || {};
    var page = {
      id: opts.id || C.nextPageId(),
      type: opts.type || 'content',
      layoutId: opts.layoutId || 'photo-caption',
      background: opts.background || '#ffffff',
      images: opts.images ? Object.assign({}, opts.images) : {},
      texts: opts.texts ? opts.texts.map(function (t) { return Object.assign({}, t); }) : [],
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
      images: images,
      imageFrames: imageFrames || undefined,
      texts: (page.texts || []).map(function (t) {
        return C.createTextElement(Object.assign({}, t, { id: C.nextTextId() }));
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

  C.createZineProject = function createZineProject(opts) {
    opts = opts || {};
    var format = C.resolveZineFormat(opts.format || { id: 'a5-booklet' });
    return {
      title: opts.title || 'Photo Zine',
      format: format,
      styleId: opts.styleId || 'minimal',
      gapUnits: opts.gapUnits != null ? opts.gapUnits : 0,
      pages: opts.pages || [],
      export: Object.assign({
        marginMm: 0,
        bleedMm: 3,
        pdfMode: 'sequential',
      }, opts.export || {}),
    };
  };
})(window.Collage);
