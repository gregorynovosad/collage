window.Collage = window.Collage || {};

(function (C) {
  /**
   * Generalizes the saddle-stitch nesting math that already shipped for the
   * A5 booklet (see exportPdf.js imposedSheetOrder) to signatures of any
   * page count: 4 pages/sheet for a single-fold sheet, 8 pages/sheet for a
   * sheet folded twice (quarto). Multiple signatures of the same size nest
   * inside each other at a shared spine, exactly like nesting several
   * single-fold sheets.
   *
   * sheetIndex is 0-based (0 = outermost signature). local is 1-based,
   * 1..pagesPerSheet, the page's position within ONE signature.
   *
   * Reduces to the shipped formula (front.left=n-2s, front.right=2s+1,
   * back.left=2s+2, back.right=n-2s-1) when pagesPerSheet=4 — verified in
   * dev/imposition-check.js against C.imposedSheetOrder, which is the
   * correctness oracle for this function.
   */
  C.globalPageForLocal = function globalPageForLocal(local, sheetIndex, n, pagesPerSheet) {
    var half = pagesPerSheet / 2;
    var s = sheetIndex;
    if (local <= half) return half * s + local;
    return n - half * s - (pagesPerSheet - local);
  };

  /**
   * Within-signature layout for a single-fold sheet (2-up): local page 1..4
   * to (side, row, col). Matches the shipped A5-booklet convention: front
   * shows the outside spread (back cover at position 0, front cover at
   * position 1), back shows the first inside spread — generalized to
   * whichever axis the sheet is folded along (cols=2 for a left/right
   * spine, rows=2 for a top/bottom spine).
   */
  C.singleFoldLocalOrder = function singleFoldLocalOrder(imp) {
    var vertical = imp.rows === 2;
    function pos(index) {
      return vertical ? { row: index, col: 0 } : { row: 0, col: index };
    }
    return [
      Object.assign({ local: 4, side: 'front' }, pos(0)),
      Object.assign({ local: 1, side: 'front' }, pos(1)),
      Object.assign({ local: 2, side: 'back' }, pos(0)),
      Object.assign({ local: 3, side: 'back' }, pos(1)),
    ];
  };

  /**
   * Within-signature layout for a sheet folded TWICE at right angles
   * (quarto — the A6 pocket booklet): local page 1..8 to (side, row, col)
   * on the flat A4 sheet, row 0 = the half of the sheet nearer the head
   * crease (folded first), row 1 = the other half, col 0/1 = left/right of
   * the spine crease (folded last, per the fold order pinned on the
   * a6-booklet-a4 preset).
   *
   * Derived by composing the single-fold formula above twice: once to nest
   * row 0 and row 1 as if each were its own independent 4-page
   * mini-signature (the head fold), once for the standard left/right
   * placement within each row (the spine fold) — the same principle that
   * makes multiple physical sheets nest together via globalPageForLocal.
   * This is the highest-risk part of the print-format redesign: verify with
   * dev/imposition-check.js AND a physical paper fold (fold the head crease
   * first, then the spine; slit the head crease open) before trusting it
   * for a real print run.
   */
  C.QUARTO_LOCAL_ORDER = [
    { local: 8, side: 'front', row: 0, col: 0 },
    { local: 1, side: 'front', row: 0, col: 1 },
    { local: 6, side: 'front', row: 1, col: 0 },
    { local: 3, side: 'front', row: 1, col: 1 },
    { local: 2, side: 'back', row: 0, col: 0 },
    { local: 7, side: 'back', row: 0, col: 1 },
    { local: 4, side: 'back', row: 1, col: 0 },
    { local: 5, side: 'back', row: 1, col: 1 },
  ];

  /**
   * Physical sheet-by-sheet layout for an 'imposed' (saddle-stitch) format:
   * which global page goes in which (sheet, side, row, col) cell, in
   * millimetres on the parent sheet, plus fold/cut guide lines. Consumed by
   * both exportPdf.js and BookletPreview.jsx so the PDF and the on-screen
   * preview can never drift apart.
   */
  C.buildSheetPlan = function buildSheetPlan(project, totalPages) {
    var preset = C.resolveZineFormat(project.format);
    var imp = preset.imposition;
    var n = C.paddedPageCount(totalPages, preset);
    var pagesPerSheet = imp.pagesPerSheet;
    var sheetCount = n / pagesPerSheet;
    var cellW = preset.widthMm;
    var cellH = preset.heightMm;
    var sheetW = preset.sheet.widthMm;
    var sheetH = preset.sheet.heightMm;
    var offsetX = (sheetW - imp.cols * cellW) / 2;
    var offsetY = (sheetH - imp.rows * cellH) / 2;
    var localOrder = pagesPerSheet === 8 ? C.QUARTO_LOCAL_ORDER : C.singleFoldLocalOrder(imp);

    var sides = [];
    for (var s = 0; s < sheetCount; s++) {
      ['front', 'back'].forEach(function (sideName) {
        var cells = localOrder.filter(function (c) { return c.side === sideName; }).map(function (c) {
          return {
            globalPage: C.globalPageForLocal(c.local, s, n, pagesPerSheet),
            xMm: offsetX + c.col * cellW,
            yMm: offsetY + c.row * cellH,
            wMm: cellW,
            hMm: cellH,
          };
        });

        var guides = [];
        for (var gc = 1; gc < imp.cols; gc++) {
          var gx = offsetX + gc * cellW;
          guides.push({ kind: 'fold', x1: gx, y1: 0, x2: gx, y2: sheetH });
        }
        for (var gr = 1; gr < imp.rows; gr++) {
          var gy = offsetY + gr * cellH;
          var isTrimLine = preset.needsTrim && imp.rows > 1;
          guides.push({
            kind: isTrimLine ? 'cut' : 'fold',
            x1: offsetX, y1: gy, x2: offsetX + imp.cols * cellW, y2: gy,
          });
        }

        sides.push({ sheetIndex: s, side: sideName, sheetMm: { w: sheetW, h: sheetH }, cells: cells, guides: guides });
      });
    }

    return { preset: preset, totalPages: totalPages, paddedPages: n, sheetCount: sheetCount, pagesPerSheet: pagesPerSheet, sides: sides };
  };
})(window.Collage);
