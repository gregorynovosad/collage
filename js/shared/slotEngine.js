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

  C.drawImageSlot = function drawImageSlot(ctx, img, assignment, cellRect, fit) {
    var a = assignment || { panX: 0, panY: 0, zoom: 1, rot: 0 };
    ctx.save();
    ctx.beginPath();
    ctx.rect(cellRect.cellX, cellRect.cellY, cellRect.cellW, cellRect.cellH);
    ctx.clip();
    ctx.translate(cellRect.cellX + cellRect.cellW / 2, cellRect.cellY + cellRect.cellH / 2);
    ctx.translate(a.panX * cellRect.cellW, a.panY * cellRect.cellH);
    ctx.rotate((a.rot || 0) * Math.PI / 180);
    ctx.scale(a.zoom || 1, a.zoom || 1);
    var scale = fit === 'cover'
      ? Math.max(cellRect.cellW / img.width, cellRect.cellH / img.height)
      : Math.min(cellRect.cellW / img.width, cellRect.cellH / img.height);
    var drawW = img.width * scale;
    var drawH = img.height * scale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  };

  C.photoTransformStyle = function photoTransformStyle(assignment) {
    var a = assignment || { panX: 0, panY: 0, zoom: 1, rot: 0 };
    return 'translate(' + (a.panX * 100) + '%, ' + (a.panY * 100) + '%) rotate(' + (a.rot || 0) + 'deg) scale(' + (a.zoom || 1) + ')';
  };

  C.defaultAssignment = function defaultAssignment(photoId) {
    return { photoId: photoId, panX: 0, panY: 0, zoom: 1, rot: 0 };
  };
})(window.Collage);
