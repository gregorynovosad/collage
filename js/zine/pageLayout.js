window.Collage = window.Collage || {};

(function (C) {
  /** Normalized image + text slot definitions for zine page layouts. */
  C.ZINE_LAYOUTS = {
    'single-full': {
      id: 'single-full',
      category: 'bleed',
      imageSlots: [{ x: 0, y: 0, w: 1, h: 1 }],
      textSlots: [],
    },
    'photo-caption': {
      id: 'photo-caption',
      category: 'bleed',
      imageSlots: [{ x: 0.04, y: 0.04, w: 0.92, h: 0.78 }],
      textSlots: [
        { role: 'caption', x: 0.08, y: 0.86, w: 0.84, h: 0.08, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'single-mat': {
      id: 'single-mat',
      category: 'mat',
      imageSlots: [{ x: 0.12, y: 0.10, w: 0.76, h: 0.80 }],
      textSlots: [],
    },
    'single-mat-caption': {
      id: 'single-mat-caption',
      category: 'mat',
      imageSlots: [{ x: 0.12, y: 0.08, w: 0.76, h: 0.70 }],
      textSlots: [
        { role: 'caption', x: 0.12, y: 0.82, w: 0.76, h: 0.10, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'single-framed': {
      id: 'single-framed',
      category: 'framed',
      imageSlots: [{ x: 0.12, y: 0.10, w: 0.76, h: 0.80, frame: 'border', borderColor: '#000000', borderWidthMm: 1.2 }],
      textSlots: [],
    },
    'split-h': {
      id: 'split-h',
      category: 'grid',
      imageSlots: [
        { x: 0.03, y: 0.04, w: 0.46, h: 0.78 },
        { x: 0.51, y: 0.04, w: 0.46, h: 0.78 },
      ],
      textSlots: [
        { role: 'caption', x: 0.08, y: 0.86, w: 0.84, h: 0.08, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'split-v': {
      id: 'split-v',
      category: 'grid',
      imageSlots: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.4 },
        { x: 0.04, y: 0.46, w: 0.92, h: 0.4 },
      ],
      textSlots: [
        { role: 'caption', x: 0.08, y: 0.9, w: 0.84, h: 0.06, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'big-top': {
      id: 'big-top',
      category: 'grid',
      imageSlots: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.52 },
        { x: 0.04, y: 0.58, w: 0.45, h: 0.28 },
        { x: 0.51, y: 0.58, w: 0.45, h: 0.28 },
      ],
      textSlots: [
        { role: 'caption', x: 0.08, y: 0.9, w: 0.84, h: 0.06, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'hero-strip': {
      id: 'hero-strip',
      category: 'grid',
      imageSlots: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.48 },
        { x: 0.04, y: 0.54, w: 0.29, h: 0.28 },
        { x: 0.355, y: 0.54, w: 0.29, h: 0.28 },
        { x: 0.67, y: 0.54, w: 0.29, h: 0.28 },
      ],
      textSlots: [
        { role: 'caption', x: 0.08, y: 0.88, w: 0.84, h: 0.08, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'grid-2x2': {
      id: 'grid-2x2',
      category: 'grid',
      imageSlots: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.44 },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.44 },
        { x: 0.04, y: 0.52, w: 0.44, h: 0.44 },
        { x: 0.52, y: 0.52, w: 0.44, h: 0.44 },
      ],
      textSlots: [],
    },
    'grid-row-3': {
      id: 'grid-row-3',
      category: 'grid',
      imageSlots: [
        { x: 0.03, y: 0.04, w: 0.293, h: 0.78 },
        { x: 0.353, y: 0.04, w: 0.293, h: 0.78 },
        { x: 0.677, y: 0.04, w: 0.293, h: 0.78 },
      ],
      textSlots: [],
    },
    polaroid: {
      id: 'polaroid',
      category: 'polaroid',
      imageSlots: [{ x: 0.14, y: 0.1, w: 0.72, h: 0.58, frame: 'polaroid', tilt: -2 }],
      textSlots: [
        { role: 'caption', x: 0.16, y: 0.72, w: 0.68, h: 0.08, fontSizePx: 11, weight: '400', align: 'center' },
      ],
    },
    'polaroid-stack': {
      id: 'polaroid-stack',
      category: 'polaroid',
      imageSlots: [
        { x: 0.12, y: 0.05, w: 0.76, h: 0.38, frame: 'polaroid', tilt: -3 },
        { x: 0.12, y: 0.48, w: 0.76, h: 0.38, frame: 'polaroid', tilt: 2 },
      ],
      textSlots: [],
    },
    'polaroid-trio': {
      id: 'polaroid-trio',
      category: 'polaroid',
      imageSlots: [
        { x: 0.08, y: 0.06, w: 0.4, h: 0.36, frame: 'polaroid', tilt: -4 },
        { x: 0.52, y: 0.1, w: 0.4, h: 0.36, frame: 'polaroid', tilt: 3 },
        { x: 0.3, y: 0.5, w: 0.4, h: 0.36, frame: 'polaroid', tilt: -1 },
      ],
      textSlots: [],
    },
  };

  C.ZINE_LAYOUT_CATEGORY_ORDER = ['bleed', 'mat', 'framed', 'grid', 'polaroid'];

  C.getZineLayout = function getZineLayout(layoutId) {
    return C.ZINE_LAYOUTS[layoutId] || C.ZINE_LAYOUTS['photo-caption'];
  };

  C.mmToPx = function mmToPx(mm, dpi) {
    return Math.round((mm / 25.4) * (dpi || 300));
  };

  C.getPagePixelSize = function getPagePixelSize(format, opts) {
    opts = opts || {};
    var dpi = opts.dpi || 300;
    var bleedMm = opts.bleedMm || 0;
    var fmt = C.resolveZineFormat(format);
    var w = C.mmToPx(fmt.widthMm + 2 * bleedMm, dpi);
    var h = C.mmToPx(fmt.heightMm + 2 * bleedMm, dpi);
    return {
      w: w,
      h: h,
      trimW: C.mmToPx(fmt.widthMm, dpi),
      trimH: C.mmToPx(fmt.heightMm, dpi),
      bleedPx: C.mmToPx(bleedMm, dpi),
      dpi: dpi,
      widthMm: fmt.widthMm,
      heightMm: fmt.heightMm,
      ratio: fmt.widthMm / fmt.heightMm,
    };
  };

  C.insetSlots = function insetSlots(slots, marginMm, pageMm) {
    if (!marginMm || marginMm <= 0) return slots.map(function (s) { return Object.assign({}, s); });
    var mx = marginMm / pageMm.widthMm;
    var my = marginMm / pageMm.heightMm;
    var innerW = 1 - 2 * mx;
    var innerH = 1 - 2 * my;
    return slots.map(function (s) {
      return Object.assign({}, s, {
        x: mx + s.x * innerW,
        y: my + s.y * innerH,
        w: s.w * innerW,
        h: s.h * innerH,
      });
    });
  };

  /** The layout's default image slots (before any page.imageFrames overrides) — the "snap back to original position" target. */
  C.defaultImageSlots = function defaultImageSlots(page, project) {
    var layout = C.getZineLayout(page.layoutId);
    var marginMm = (project && project.export && project.export.marginMm) || 0;
    var format = project ? project.format : { widthMm: 148, heightMm: 210 };
    return C.insetSlots(layout.imageSlots, marginMm, format);
  };

  C.resolvePageLayout = function resolvePageLayout(page, style, project) {
    var layout = C.getZineLayout(page.layoutId);
    var stylePack = style || C.getZineStyle(page && project ? project.styleId : 'minimal');
    var marginMm = (project && project.export && project.export.marginMm) || 0;
    var format = project ? project.format : { widthMm: 148, heightMm: 210 };
    var imageSlots = C.insetSlots(layout.imageSlots, marginMm, format);
    var textSlots = C.insetSlots(layout.textSlots, marginMm, format);
    var gapUnits = project && project.gapUnits != null ? project.gapUnits : (stylePack.gapUnits || 0);
    var frames = page && page.imageFrames;

    if (frames) {
      imageSlots = imageSlots.map(function (slot, i) {
        var ov = frames[i] != null ? frames[i] : frames[String(i)];
        if (!ov) return slot;
        var geom = C.clampImageFrame({
          x: ov.x != null ? ov.x : slot.x,
          y: ov.y != null ? ov.y : slot.y,
          w: ov.w != null ? ov.w : slot.w,
          h: ov.h != null ? ov.h : slot.h,
        });
        var next = Object.assign({}, slot, geom);
        if (ov.borderEnabled === true) {
          next.frame = 'border';
        } else if (ov.borderEnabled === false && slot.frame === 'border') {
          next.frame = undefined;
        }
        if (ov.borderColor != null) next.borderColor = ov.borderColor;
        if (ov.borderWidthMm != null) next.borderWidthMm = ov.borderWidthMm;
        return next;
      });
    }

    return {
      layoutId: layout.id,
      imageSlots: imageSlots,
      textSlots: textSlots,
      gapPct: (gapUnits || 0) / 1000,
      frameColor: stylePack.frameColor || '#ffffff',
      paperColor: page.background || stylePack.paperColor || '#ffffff',
    };
  };

  /** Freely-placed text boxes (role 'custom', added via the text tool) aren't tied to a layout slot — pass them through untouched instead of reconciling them against textSlots. */
  C.applyLayoutTexts = function applyLayoutTexts(page, stylePack, titleFallback) {
    var layout = C.getZineLayout(page.layoutId);
    var slotRoles = {};
    layout.textSlots.forEach(function (s) { slotRoles[s.role] = true; });
    var existingByRole = {};
    (page.texts || []).forEach(function (t) {
      if (!existingByRole[t.role]) existingByRole[t.role] = t;
    });
    var texts = layout.textSlots.map(function (slot) {
      var prev = existingByRole[slot.role];
      var defaults = (stylePack && stylePack.textDefaults && stylePack.textDefaults[slot.role]) || {};
      var content = prev ? prev.content : (defaults.content || (slot.role === 'title' ? (titleFallback || '') : ''));
      return C.createTextElement(Object.assign({}, defaults, slot, {
        id: prev ? prev.id : undefined,
        content: content,
        fontFamily: (prev && prev.fontFamily) || defaults.fontFamily || stylePack.fontFamily,
        color: (prev && prev.color) || defaults.color || stylePack.textColor,
        fontSizePx: (prev && prev.fontSizePx) || slot.fontSizePx || defaults.fontSizePx || 14,
        weight: (prev && prev.weight) || slot.weight || defaults.weight || '400',
        align: (prev && prev.align) || slot.align || defaults.align || 'center',
        rot: prev ? prev.rot : 0,
      }));
    });
    var freeTexts = (page.texts || []).filter(function (t) { return !slotRoles[t.role]; });
    return Object.assign({}, page, { texts: texts.concat(freeTexts) });
  };
})(window.Collage);
