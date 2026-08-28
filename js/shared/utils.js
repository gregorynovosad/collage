window.Collage = window.Collage || {};

(function (C) {
  C.clamp = function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  };

  C.snapToTargets = function snapToTargets(value, targets, epsilon) {
    for (var i = 0; i < targets.length; i++) {
      if (Math.abs(value - targets[i]) <= epsilon) return targets[i];
    }
    return value;
  };

  C.ROTATION_SNAP_TARGETS = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
  C.snapRotation = function snapRotation(deg, epsilon) {
    return C.snapToTargets(deg, C.ROTATION_SNAP_TARGETS, epsilon != null ? epsilon : 3);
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

  var bgImageSeq = 0;
  C.nextBgImageId = function nextBgImageId() {
    return 'bg' + (++bgImageSeq);
  };

  /** Bumps the id counters past any restored ids, so newly created items never collide after a project is loaded from storage. */
  C.seedIdCounters = function seedIdCounters(photoIds, pageIds, textIds, bgImageIds) {
    function maxSuffix(ids, prefix) {
      var max = 0;
      (ids || []).forEach(function (id) {
        if (typeof id === 'string' && id.indexOf(prefix) === 0 && /^\d+$/.test(id.slice(prefix.length))) {
          max = Math.max(max, parseInt(id.slice(prefix.length), 10));
        }
      });
      return max;
    }
    photoSeq = Math.max(photoSeq, maxSuffix(photoIds, 'p'));
    pageSeq = Math.max(pageSeq, maxSuffix(pageIds, 'pg'));
    textSeq = Math.max(textSeq, maxSuffix(textIds, 'tx'));
    bgImageSeq = Math.max(bgImageSeq, maxSuffix(bgImageIds, 'bg'));
  };

  C.ACCENT = 'oklch(58% 0.14 260)';
  C.GAP_SWATCHES = ['#ffffff', '#111111', '#e5e2da', '#4a5fd1'];
})(window.Collage);
