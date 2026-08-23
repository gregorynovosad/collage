window.Collage = window.Collage || {};

(function (C) {
  C.ZINE_STYLES = {
    minimal: {
      id: 'minimal',
      paperColor: '#ffffff',
      frameColor: '#ffffff',
      textColor: '#222222',
      fontFamily: "Helvetica, 'Helvetica Neue', Arial, sans-serif",
      gapUnits: 0,
      coverLayoutId: 'cover-hero',
      contentLayoutIds: [
        'photo-caption', 'single-full',
        'single-mat', 'single-mat-caption',
        'single-framed',
        'split-h', 'split-v', 'big-top', 'hero-strip', 'grid-2x2', 'grid-row-3',
        'polaroid', 'polaroid-stack', 'polaroid-trio',
        'travel-cover',
      ],
      backLayoutId: 'photo-caption',
      textDefaults: {
        title: { fontSizePx: 18, weight: '700', align: 'center' },
        caption: { fontSizePx: 11, weight: '400', align: 'center', content: '' },
      },
    },
  };

  C.getZineStyle = function getZineStyle(styleId) {
    return C.ZINE_STYLES[styleId] || C.ZINE_STYLES.minimal;
  };

  C.listZineStyles = function listZineStyles() {
    return Object.keys(C.ZINE_STYLES).map(function (k) { return C.ZINE_STYLES[k]; });
  };

  C.layoutsForStyle = function layoutsForStyle(styleId) {
    var style = C.getZineStyle(styleId);
    var ids = [style.coverLayoutId].concat(style.contentLayoutIds);
    if (style.backLayoutId && ids.indexOf(style.backLayoutId) < 0) ids.push(style.backLayoutId);
    var seen = {};
    return ids.filter(function (id) {
      if (seen[id]) return false;
      seen[id] = true;
      return !!C.ZINE_LAYOUTS[id];
    });
  };
})(window.Collage);
