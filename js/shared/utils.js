window.Collage = window.Collage || {};

(function (C) {
  C.clamp = function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  };

  C.loadImage = function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  };

  C.computeExportSize = function computeExportSize(format) {
    if (format.print) return format.print;
    if (format.ratio >= 1) return { w: 2000, h: Math.round(2000 / format.ratio) };
    return { h: 2000, w: Math.round(2000 * format.ratio) };
  };

  var photoSeq = 0;
  C.nextPhotoId = function nextPhotoId() {
    return 'p' + (++photoSeq);
  };

  var pageSeq = 0;
  C.nextPageId = function nextPageId() {
    return 'pg' + (++pageSeq);
  };

  var textSeq = 0;
  C.nextTextId = function nextTextId() {
    return 'tx' + (++textSeq);
  };

  C.ACCENT = 'oklch(58% 0.14 260)';
  C.GAP_SWATCHES = ['#ffffff', '#111111', '#e5e2da', '#4a5fd1'];
})(window.Collage);
