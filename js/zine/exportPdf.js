window.Collage = window.Collage || {};

(function (C) {
  function wrapText(ctx, text, maxWidth) {
    var words = String(text || '').split(/\s+/);
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  function drawPolaroidFrame(ctx, slotPx, frameColor) {
    var pad = Math.min(slotPx.outerW, slotPx.outerH) * 0.06;
    var bottomExtra = pad * 2.2;
    ctx.save();
    ctx.fillStyle = frameColor || '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillRect(slotPx.outerX - pad, slotPx.outerY - pad, slotPx.outerW + 2 * pad, slotPx.outerH + pad + bottomExtra);
    ctx.restore();
  }

  C.renderPageToCanvas = async function renderPageToCanvas(project, page, photos, bgImages, opts) {
    opts = opts || {};
    var bleedMm = opts.bleedMm != null ? opts.bleedMm : ((project.export && project.export.bleedMm) || 0);
    var dpi = opts.dpi || 300;
    var size = C.getPagePixelSize(project.format, { bleedMm: bleedMm, dpi: dpi });
    var style = C.getZineStyle(project.styleId);
    var resolved = C.resolvePageLayout(page, style, project);
    var isFullBleed = C.pageIsFullBleedSingle(page);
    var canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = resolved.paperColor;
    ctx.fillRect(0, 0, size.w, size.h);

    // Wait for any web fonts (see js/zine/fonts.js) to finish loading, otherwise
    // Canvas2D text can silently rasterize with a fallback font.
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) { /* ignore */ }
    }

    // Full-bleed background image, drawn before any photo slot so "contain"-fit
    // letterbox gaps reveal it underneath without any extra per-slot handling.
    var bgImage = page.backgroundImageId ? (bgImages || []).find(function (b) { return b.id === page.backgroundImageId; }) : null;
    if (bgImage) {
      try {
        var bgImg = await C.loadImage(bgImage.url);
        C.drawImageSlot(ctx, bgImg, { panX: 0, panY: 0, zoom: 1, rot: 0 }, { cellX: 0, cellY: 0, cellW: size.w, cellH: size.h }, 'cover');
      } catch (e) { /* keep flat fallback fill */ }
    }

    var bleedPx = size.bleedPx || 0;
    var contentW = size.trimW;
    var contentH = size.trimH;
    var offsetX = bleedPx;
    var offsetY = bleedPx;

    // Scale factor relative to ~screen 800px preview for font sizes
    var scale = contentW / 600;

    for (var i = 0; i < resolved.imageSlots.length; i++) {
      var slot = resolved.imageSlots[i];
      var a = page.images && page.images[i];
      var photo = a && a.photoId ? photos.find(function (p) { return p.id === a.photoId; }) : null;
      var slotPx = C.rectToPixels(slot, contentW, contentH, resolved.gapPct);
      slotPx = {
        outerX: slotPx.outerX + offsetX,
        outerY: slotPx.outerY + offsetY,
        outerW: slotPx.outerW,
        outerH: slotPx.outerH,
        cellX: slotPx.cellX + offsetX,
        cellY: slotPx.cellY + offsetY,
        cellW: slotPx.cellW,
        cellH: slotPx.cellH,
      };

      if (slot.frame === 'polaroid') {
        ctx.save();
        if (slot.tilt) {
          var cx = slotPx.outerX + slotPx.outerW / 2;
          var cy = slotPx.outerY + slotPx.outerH / 2;
          ctx.translate(cx, cy);
          ctx.rotate(slot.tilt * Math.PI / 180);
          ctx.translate(-cx, -cy);
        }
        drawPolaroidFrame(ctx, slotPx, resolved.frameColor);
        if (photo) {
          var img = await C.loadImage(photo.url);
          C.drawImageSlot(ctx, img, a, slotPx);
        }
        ctx.restore();
      } else if (slot.frame === 'border') {
        var borderWidthPx = C.mmToPx(slot.borderWidthMm || 1.2, dpi);
        if (photo) {
          var imgB = await C.loadImage(photo.url);
          C.drawImageSlot(ctx, imgB, a, slotPx, 'contain', { color: slot.borderColor || '#000000', widthPx: borderWidthPx });
        } else {
          ctx.save();
          ctx.strokeStyle = slot.borderColor || '#000000';
          ctx.lineWidth = borderWidthPx;
          ctx.strokeRect(
            slotPx.cellX + borderWidthPx / 2,
            slotPx.cellY + borderWidthPx / 2,
            slotPx.cellW - borderWidthPx,
            slotPx.cellH - borderWidthPx
          );
          ctx.restore();
        }
      } else if (photo) {
        var img2 = await C.loadImage(photo.url);
        C.drawImageSlot(ctx, img2, a, slotPx, isFullBleed ? 'cover' : 'contain');
      }
    }

    (page.texts || []).forEach(function (textEl) {
      drawTextOnBleed(ctx, textEl, contentW, contentH, offsetX, offsetY, scale);
    });

    for (var k = 0; k < (page.stickers || []).length; k++) {
      var st = page.stickers[k];
      var asset = C.getStickerAsset(st.assetId);
      if (!asset) continue;
      try {
        var stImg = await C.loadStickerImage(asset, st.color);
        var sw = st.w * contentW;
        var sh = st.h * contentH;
        var scx = st.x * contentW + offsetX + sw / 2;
        var scy = st.y * contentH + offsetY + sh / 2;
        ctx.save();
        ctx.translate(scx, scy);
        if (st.rot) ctx.rotate(st.rot * Math.PI / 180);
        ctx.scale(st.flipX ? -1 : 1, 1);
        ctx.drawImage(stImg, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      } catch (e) { /* skip a broken sticker rather than failing the whole export */ }
    }

    return canvas;
  };

  function drawTextOnBleed(ctx, textEl, contentW, contentH, offsetX, offsetY, scale) {
    var x = textEl.x * contentW + offsetX;
    var y = textEl.y * contentH + offsetY;
    var w = textEl.w * contentW;
    var h = textEl.h * contentH;
    var fontSize = (textEl.fontSizePx || 14) * (scale || 1);
    ctx.save();
    if (textEl.rot) {
      var cx = x + w / 2;
      var cy = y + h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(textEl.rot * Math.PI / 180);
      ctx.translate(-cx, -cy);
    }
    ctx.fillStyle = textEl.color || '#222';
    ctx.textAlign = textEl.align || 'center';
    ctx.textBaseline = 'top';
    ctx.font = (textEl.weight || '400') + ' ' + fontSize + 'px ' + (textEl.fontFamily || 'sans-serif');
    var lines = wrapText(ctx, textEl.content, w);
    var lineHeight = fontSize * 1.25;
    var totalH = lines.length * lineHeight;
    var startY = y + Math.max(0, (h - totalH) / 2);
    var tx = textEl.align === 'left' ? x : (textEl.align === 'right' ? x + w : x + w / 2);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], tx, startY + i * lineHeight, w);
    }
    ctx.restore();
  }

  function getJsPDF() {
    return window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : window.jsPDF;
  }

  C.exportSequentialPdf = async function exportSequentialPdf(project, photos, bgImages) {
    var JsPDF = getJsPDF();
    if (!JsPDF) throw new Error('jsPDF not loaded');
    var bleedMm = (project.export && project.export.bleedMm) || 0;
    var fmt = C.resolveZineFormat(project.format);
    var pageW = fmt.widthMm + 2 * bleedMm;
    var pageH = fmt.heightMm + 2 * bleedMm;
    var pdf = new JsPDF({
      orientation: pageW >= pageH ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [pageW, pageH],
    });

    for (var i = 0; i < project.pages.length; i++) {
      if (i > 0) pdf.addPage([pageW, pageH], pageW >= pageH ? 'landscape' : 'portrait');
      var canvas = await C.renderPageToCanvas(project, project.pages[i], photos, bgImages, { bleedMm: bleedMm, dpi: 200 });
      var data = canvas.toDataURL('image/jpeg', 0.92);
      pdf.addImage(data, 'JPEG', 0, 0, pageW, pageH);
    }

    var safeTitle = (project.title || 'zine').replace(/[^\w\-]+/g, '_').slice(0, 40);
    pdf.save(safeTitle + '.pdf');
  };

  /** Pad page count to a multiple (4 for a single-fold sheet, 8 for a4-quarto). */
  C.padPagesForImposition = function padPagesForImposition(pages, paperColor, multiple) {
    multiple = multiple || 4;
    var next = pages.slice();
    while (next.length % multiple !== 0) {
      next.push(C.createPage({
        type: 'content',
        layoutId: 'single-full',
        background: paperColor || '#ffffff',
        images: {},
        texts: [],
      }));
    }
    return next;
  };

  /**
   * Sheet s (0-based), n pages (multiple of 4), 1-based page numbers:
   * front: left n-2s, right 2s+1
   * back:  left 2s+2, right n-2s-1
   * Thin wrapper over the generalized C.globalPageForLocal (imposition.js) —
   * kept as the correctness oracle that generalization is checked against.
   */
  C.imposedSheetOrder = function imposedSheetOrder(n) {
    var sheets = [];
    var sheetCount = n / 4;
    for (var s = 0; s < sheetCount; s++) {
      sheets.push({
        front: { left: C.globalPageForLocal(4, s, n, 4), right: C.globalPageForLocal(1, s, n, 4) },
        back: { left: C.globalPageForLocal(2, s, n, 4), right: C.globalPageForLocal(3, s, n, 4) },
      });
    }
    return sheets;
  };

  function drawGuide(pdf, g, pass) {
    if (g.kind === 'fold' && pass === 'before') {
      pdf.setDrawColor(210, 210, 210);
      pdf.setLineWidth(0.1);
      if (pdf.setLineDashPattern) pdf.setLineDashPattern([1, 1], 0);
      pdf.line(g.x1, g.y1, g.x2, g.y2);
    } else if (g.kind === 'cut') {
      pdf.setDrawColor(190, 70, 70);
      pdf.setLineWidth(pass === 'before' ? 0.4 : 0.35);
      if (pdf.setLineDashPattern) pdf.setLineDashPattern([2.5, 1.5], 0);
      pdf.line(g.x1, g.y1, g.x2, g.y2);
      if (pass === 'before') {
        if (pdf.setLineDashPattern) pdf.setLineDashPattern([], 0);
        pdf.setFontSize(6);
        pdf.setTextColor(190, 70, 70);
        pdf.text('CUT / COUPER', (g.x1 + g.x2) / 2, g.y1 - 1.2, { align: 'center' });
      }
    }
  }

  function drawGuides(pdf, guides, pass) {
    guides.forEach(function (g) { drawGuide(pdf, g, pass); });
    if (pdf.setLineDashPattern) pdf.setLineDashPattern([], 0);
  }

  C.exportImposedPdf = async function exportImposedPdf(project, photos, bgImages) {
    var JsPDF = getJsPDF();
    if (!JsPDF) throw new Error('jsPDF not loaded');
    var style = C.getZineStyle(project.styleId);
    var fmt = C.resolveZineFormat(project.format);
    var padded = C.padPagesForImposition(project.pages, style.paperColor, C.pageMultipleFor(fmt));
    var plan = C.buildSheetPlan(project, padded.length);
    var sheetW = plan.sides[0].sheetMm.w;
    var sheetH = plan.sides[0].sheetMm.h;

    var pdf = new JsPDF({
      orientation: sheetW >= sheetH ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [sheetW, sheetH],
    });

    for (var i = 0; i < plan.sides.length; i++) {
      var side = plan.sides[i];
      if (i > 0) pdf.addPage([sheetW, sheetH], sheetW >= sheetH ? 'landscape' : 'portrait');
      drawGuides(pdf, side.guides, 'before');
      for (var c = 0; c < side.cells.length; c++) {
        var cell = side.cells[c];
        var page = padded[cell.globalPage - 1];
        var canvas = await C.renderPageToCanvas(
          Object.assign({}, project, { format: fmt, pages: padded }),
          page,
          photos,
          bgImages,
          { bleedMm: 0, dpi: 180 }
        );
        var data = canvas.toDataURL('image/jpeg', 0.9);
        pdf.addImage(data, 'JPEG', cell.xMm, cell.yMm, cell.wMm, cell.hMm);
      }
      drawGuides(pdf, side.guides, 'after');
    }

    var safeTitle = (project.title || 'zine').replace(/[^\w\-]+/g, '_').slice(0, 40);
    pdf.save(safeTitle + '-' + fmt.id + '.pdf');
  };

  /**
   * Classic one-sheet 8-page zine on a single A4 landscape page.
   * Grid (2×4), top row rotated 180°:
   *   [5↑][4↑][3↑][2↑]
   *   [6 ][7 ][8 ][1 ]
   * Print single-sided, fold to crease, cut center slit, fold into booklet.
   */
  C.ONE_SHEET_A4 = { widthMm: 297, heightMm: 210 };
  C.ONE_SHEET_PAGE_ORDER = [
    // { page: 1-based, col, row, rotate180 }
    { page: 5, col: 0, row: 0, rotate180: true },
    { page: 4, col: 1, row: 0, rotate180: true },
    { page: 3, col: 2, row: 0, rotate180: true },
    { page: 2, col: 3, row: 0, rotate180: true },
    { page: 6, col: 0, row: 1, rotate180: false },
    { page: 7, col: 1, row: 1, rotate180: false },
    { page: 8, col: 2, row: 1, rotate180: false },
    { page: 1, col: 3, row: 1, rotate180: false },
  ];

  C.padOrTrimToEightPages = function padOrTrimToEightPages(pages, paperColor) {
    var next = pages.slice(0, 8);
    while (next.length < 8) {
      next.push(C.createPage({
        type: 'content',
        layoutId: 'single-full',
        background: paperColor || '#ffffff',
        images: {},
        texts: [],
      }));
    }
    return next;
  };

  C.exportOneSheetA4Pdf = async function exportOneSheetA4Pdf(project, photos, bgImages) {
    var JsPDF = getJsPDF();
    if (!JsPDF) throw new Error('jsPDF not loaded');
    var style = C.getZineStyle(project.styleId);
    var eight = C.padOrTrimToEightPages(project.pages, style.paperColor);
    var sheetW = C.ONE_SHEET_A4.widthMm;
    var sheetH = C.ONE_SHEET_A4.heightMm;
    var panelW = sheetW / 4;
    var panelH = sheetH / 2;
    var panelFormat = { id: 'custom', widthMm: panelW, heightMm: panelH };
    var marginMm = Math.min(4, (project.export && project.export.marginMm != null) ? project.export.marginMm : 4);
    var renderProject = Object.assign({}, project, {
      format: panelFormat,
      pages: eight,
      export: Object.assign({}, project.export || {}, { marginMm: marginMm, bleedMm: 0 }),
    });

    var pdf = new JsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    // Fold guides (light grey)
    pdf.setDrawColor(210, 210, 210);
    pdf.setLineWidth(0.1);
    for (var g = 1; g < 4; g++) {
      if (pdf.setLineDashPattern) pdf.setLineDashPattern([1, 1], 0);
      pdf.line(g * panelW, 0, g * panelW, sheetH);
    }
    pdf.line(0, panelH, sheetW, panelH);

    // Cut slit guide: horizontal center, middle two panels only
    pdf.setDrawColor(190, 70, 70);
    pdf.setLineWidth(0.4);
    if (pdf.setLineDashPattern) pdf.setLineDashPattern([2.5, 1.5], 0);
    pdf.line(panelW, panelH, 3 * panelW, panelH);
    if (pdf.setLineDashPattern) pdf.setLineDashPattern([], 0);
    pdf.setFontSize(6);
    pdf.setTextColor(190, 70, 70);
    pdf.text('CUT / COUPER', sheetW / 2, panelH - 1.2, { align: 'center' });

    for (var j = 0; j < C.ONE_SHEET_PAGE_ORDER.length; j++) {
      var cell = C.ONE_SHEET_PAGE_ORDER[j];
      var page = eight[cell.page - 1];
      var srcCanvas = await C.renderPageToCanvas(renderProject, page, photos, bgImages, { bleedMm: 0, dpi: 200 });
      var drawCanvas = srcCanvas;
      if (cell.rotate180) {
        drawCanvas = document.createElement('canvas');
        drawCanvas.width = srcCanvas.width;
        drawCanvas.height = srcCanvas.height;
        var ctx = drawCanvas.getContext('2d');
        ctx.translate(drawCanvas.width, drawCanvas.height);
        ctx.rotate(Math.PI);
        ctx.drawImage(srcCanvas, 0, 0);
      }
      var data = drawCanvas.toDataURL('image/jpeg', 0.92);
      pdf.addImage(data, 'JPEG', cell.col * panelW, cell.row * panelH, panelW, panelH);
    }

    // Redraw cut guide on top of images so it stays visible
    pdf.setDrawColor(190, 70, 70);
    pdf.setLineWidth(0.35);
    if (pdf.setLineDashPattern) pdf.setLineDashPattern([2.5, 1.5], 0);
    pdf.line(panelW, panelH, 3 * panelW, panelH);
    if (pdf.setLineDashPattern) pdf.setLineDashPattern([], 0);

    var safeTitle = (project.title || 'zine').replace(/[^\w\-]+/g, '_').slice(0, 40);
    pdf.save(safeTitle + '-onesheet-a4.pdf');
  };
})(window.Collage);
