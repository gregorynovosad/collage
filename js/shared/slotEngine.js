window.Collage = window.Collage || {};

(function (C) {
  C.rectToPixels = function rectToPixels(slot, pageW, pageH, gapPct) {
    var outerX = slot.x * pageW;
    var outerY = slot.y * pageH;
    var outerW = slot.w * pageW;
    var outerH = slot.h * pageH;
    var padX = outerW * (gapPct || 0);
    var padY = outerH * (gapPct || 0);
    return {
      outerX: outerX,
      outerY: outerY,
      outerW: outerW,
      outerH: outerH,
      cellX: outerX + padX,
      cellY: outerY + padY,
      cellW: outerW - 2 * padX,
      cellH: outerH - 2 * padY,
    };
  };

  /**
   * A spread photo ('left'/'right') is drawn as if it sat on a virtual
   * canvas twice as wide as the cell, pivoting at the gutter edge, then
   * clipped to just this cell. Because both facing pages compute that same
   * virtual width and pivot from their own side, identical pan/zoom/rot
   * values on both halves line up into one continuous image once the pages
   * are physically adjacent — see C.spreadWrapperStyle for the CSS twin of
   * this math.
   */
  C.drawImageSlot = function drawImageSlot(ctx, img, assignment, cellRect, fit, border) {
    var a = assignment || { panX: 0, panY: 0, zoom: 1, rot: 0 };
    ctx.save();
    ctx.beginPath();
    ctx.rect(cellRect.cellX, cellRect.cellY, cellRect.cellW, cellRect.cellH);
    ctx.clip();
    var virtualW = a.spread ? cellRect.cellW * 2 : cellRect.cellW;
    var centerX = cellRect.cellX + cellRect.cellW / 2;
    if (a.spread === 'left') centerX = cellRect.cellX + cellRect.cellW;
    else if (a.spread === 'right') centerX = cellRect.cellX;
    ctx.translate(centerX, cellRect.cellY + cellRect.cellH / 2);
    ctx.translate(a.panX * virtualW, a.panY * cellRect.cellH);
    ctx.rotate((a.rot || 0) * Math.PI / 180);
    ctx.scale(a.zoom || 1, a.zoom || 1);
    var scale = fit === 'cover'
      ? Math.max(virtualW / img.width, cellRect.cellH / img.height)
      : Math.min(virtualW / img.width, cellRect.cellH / img.height);
    var drawW = img.width * scale;
    var drawH = img.height * scale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    if (border) {
      // Stroke around the actual (letterboxed) photo bounds, not the cell,
      // so the frame hugs the visible image rather than the empty slot.
      ctx.lineWidth = border.widthPx / (a.zoom || 1);
      ctx.strokeStyle = border.color || '#000000';
      ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();
  };

  C.photoTransformStyle = function photoTransformStyle(assignment) {
    var a = assignment || { panX: 0, panY: 0, zoom: 1, rot: 0 };
    return 'translate(' + (a.panX * 100) + '%, ' + (a.panY * 100) + '%) rotate(' + (a.rot || 0) + 'deg) scale(' + (a.zoom || 1) + ')';
  };

  /** CSS twin of the spread math in C.drawImageSlot: doubles the wrapper width and offsets it so its center lands on the gutter edge, matching the canvas pivot exactly. */
  C.spreadWrapperStyle = function spreadWrapperStyle(side) {
    if (side === 'left') return { position: 'absolute', top: 0, left: 0, width: '200%', height: '100%' };
    if (side === 'right') return { position: 'absolute', top: 0, left: '-100%', width: '200%', height: '100%' };
    return { position: 'absolute', inset: 0 };
  };

  C.defaultAssignment = function defaultAssignment(photoId) {
    return { photoId: photoId, panX: 0, panY: 0, zoom: 1, rot: 0 };
  };
})(window.Collage);
