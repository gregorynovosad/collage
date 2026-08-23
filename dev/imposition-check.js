#!/usr/bin/env node
'use strict';

/**
 * Zero-dependency correctness check for the zine print-format imposition
 * math (js/zine/imposition.js). Not part of the deployed app — excluded
 * from the deploy rsync.
 *
 * This checks that the generalized nesting formula reproduces the shipped,
 * already-working A5-booklet imposition exactly (the oracle), and that
 * every imposed preset's sheet plan is a valid bijection (every page and
 * every physical slot used exactly once). It does NOT verify that the new
 * A6 quarto fold order is physically correct — no automated test can
 * verify folded paper. A physical paper-fold test is still required before
 * treating the A6 preset as done (see the plan / commit message).
 *
 * Run: node dev/imposition-check.js
 */

global.window = { Collage: {} };
require('../js/shared/utils.js');
require('../js/zine/model.js');
require('../js/zine/imposition.js');
require('../js/zine/exportPdf.js');

var C = global.window.Collage;
var failures = 0;
var checks = 0;

function assert(cond, msg) {
  checks++;
  if (!cond) {
    failures++;
    console.error('FAIL: ' + msg);
  }
}

// 1. Oracle: the generalized nesting formula must reproduce the shipped,
// already-working imposedSheetOrder exactly for pagesPerSheet=4.
[4, 8, 12, 20].forEach(function (n) {
  var shipped = C.imposedSheetOrder(n);
  for (var s = 0; s < shipped.length; s++) {
    var fl = C.globalPageForLocal(4, s, n, 4);
    var fr = C.globalPageForLocal(1, s, n, 4);
    var bl = C.globalPageForLocal(2, s, n, 4);
    var br = C.globalPageForLocal(3, s, n, 4);
    assert(fl === shipped[s].front.left, 'n=' + n + ' sheet=' + s + ' front.left (' + fl + ' vs ' + shipped[s].front.left + ')');
    assert(fr === shipped[s].front.right, 'n=' + n + ' sheet=' + s + ' front.right');
    assert(bl === shipped[s].back.left, 'n=' + n + ' sheet=' + s + ' back.left');
    assert(br === shipped[s].back.right, 'n=' + n + ' sheet=' + s + ' back.right');
  }
});

// 2. Every imposed preset, several page counts: every page 1..paddedPages
// appears exactly once, every physical slot is used exactly once, cells
// tile the sheet without overlap, and sheet count is consistent.
['a5-booklet-a4', 'a5l-booklet-a4', 'a6-booklet-a4'].forEach(function (id) {
  [4, 8, 12, 16, 24].forEach(function (n) {
    var project = { format: { id: id } };
    var plan = C.buildSheetPlan(project, n);
    var seenPages = {};
    var seenSlots = {};

    plan.sides.forEach(function (side) {
      side.cells.forEach(function (cell) {
        assert(!seenPages[cell.globalPage], id + ' n=' + n + ': page ' + cell.globalPage + ' used exactly once');
        seenPages[cell.globalPage] = true;

        var slotKey = side.sheetIndex + '/' + side.side + '/' + cell.xMm + '/' + cell.yMm;
        assert(!seenSlots[slotKey], id + ' n=' + n + ': slot ' + slotKey + ' used exactly once');
        seenSlots[slotKey] = true;

        assert(cell.xMm >= -0.01 && cell.xMm + cell.wMm <= side.sheetMm.w + 0.01, id + ' n=' + n + ': cell fits sheet width');
        assert(cell.yMm >= -0.01 && cell.yMm + cell.hMm <= side.sheetMm.h + 0.01, id + ' n=' + n + ': cell fits sheet height');
      });
    });

    for (var p = 1; p <= plan.paddedPages; p++) {
      assert(!!seenPages[p], id + ' n=' + n + ': page ' + p + ' present in plan');
    }
    assert(plan.sheetCount === plan.paddedPages / plan.pagesPerSheet, id + ' n=' + n + ': sheet count consistent');
  });
});

// 3. Padding: padPagesForImposition always rounds up to the preset's multiple.
['a5-booklet-a4', 'a6-booklet-a4'].forEach(function (id) {
  var fmt = C.resolveZineFormat({ id: id });
  var mult = C.pageMultipleFor(fmt);
  [1, mult - 1, mult, mult + 1].forEach(function (n) {
    if (n < 1) return;
    var pages = new Array(n).fill(0);
    var padded = C.padPagesForImposition(pages, '#fff', mult);
    assert(padded.length % mult === 0, id + ' pad n=' + n + ' -> multiple of ' + mult);
    assert(padded.length >= n, id + ' pad n=' + n + ' does not trim');
  });
});

console.log(checks + ' checks, ' + failures + ' failure(s).');
if (failures) {
  console.error('\nFAILED — do not trust the imposition math until this passes.');
  process.exit(1);
}
console.log('\nAll checks passed. Remember: this does NOT replace the mandatory physical paper-fold test for the A6 preset.');
