window.Collage = window.Collage || {};

(function (C) {
  function assignPhotosToLayout(layoutId, photoIds) {
    var layout = C.getZineLayout(layoutId);
    var images = {};
    var n = Math.min(layout.imageSlots.length, photoIds.length);
    for (var i = 0; i < n; i++) {
      images[i] = C.defaultAssignment(photoIds[i]);
    }
    return images;
  }

  function slotCount(layoutId) {
    return C.getZineLayout(layoutId).imageSlots.length;
  }

  function pickContentLayout(style, remainingCount, rotationIndex) {
    var ids = style.contentLayoutIds;
    var candidates = ids.filter(function (id) {
      return slotCount(id) <= remainingCount;
    });
    if (!candidates.length) {
      candidates = ids.filter(function (id) { return slotCount(id) === 1; });
      if (!candidates.length) candidates = ['photo-caption'];
    }
    return candidates[rotationIndex % candidates.length];
  }

  C.generateZine = function generateZine(opts) {
    var title = opts.title || 'Photo Zine';
    var style = C.getZineStyle(opts.styleId || 'minimal');
    var photos = opts.photos || [];
    var analyses = opts.analyses || [];

    var project = C.createZineProject({
      title: title,
      format: opts.format,
      styleId: style.id,
      gapUnits: opts.gapUnits != null ? opts.gapUnits : style.gapUnits,
      export: opts.export,
    });

    var maxPages = opts.maxPages != null ? opts.maxPages : C.maxPagesForFormat(project.format);
    if (!isFinite(maxPages) || maxPages < 1) maxPages = Number.MAX_SAFE_INTEGER;

    var heroId = C.pickHeroPhotoId(analyses);
    if (!heroId && photos.length) heroId = photos[0].id;

    var remaining = photos.map(function (p) { return p.id; }).filter(function (id) {
      return id !== heroId;
    });

    var cover = C.createPage({
      type: 'cover',
      layoutId: style.coverLayoutId,
      background: style.paperColor,
      images: heroId ? assignPhotosToLayout(style.coverLayoutId, [heroId]) : {},
    });
    cover = C.applyLayoutTexts(cover, style, title);
    project.pages.push(cover);

    // Reserve one slot for the back page when a finite max is set
    var contentCap = maxPages > 1 ? maxPages - 1 : maxPages;

    var rotation = 0;
    while (remaining.length > 0 && project.pages.length < contentCap) {
      var layoutId = pickContentLayout(style, remaining.length, rotation);
      var n = Math.min(slotCount(layoutId), remaining.length);
      var chunk = remaining.splice(0, n);
      var page = C.createPage({
        type: 'content',
        layoutId: layoutId,
        background: style.paperColor,
        images: assignPhotosToLayout(layoutId, chunk),
      });
      page = C.applyLayoutTexts(page, style, title);
      project.pages.push(page);
      rotation++;
    }

    if (project.pages.length === 1 && photos.length && project.pages.length < contentCap) {
      var filler = C.createPage({
        type: 'content',
        layoutId: style.contentLayoutIds[0] || 'photo-caption',
        background: style.paperColor,
        images: assignPhotosToLayout(style.contentLayoutIds[0] || 'photo-caption', [heroId]),
      });
      filler = C.applyLayoutTexts(filler, style, title);
      project.pages.push(filler);
    }

    if (project.pages.length < maxPages) {
      var backPhotoId = photos.length > 1 ? photos[photos.length - 1].id : heroId;
      var back = C.createPage({
        type: 'back',
        layoutId: style.backLayoutId || 'photo-caption',
        background: style.paperColor,
        images: backPhotoId ? assignPhotosToLayout(style.backLayoutId || 'photo-caption', [backPhotoId]) : {},
      });
      back = C.applyLayoutTexts(back, style, title);
      back.texts = back.texts.map(function (t) {
        if (t.role === 'caption' || t.role === 'title') {
          return Object.assign({}, t, { content: title });
        }
        return t;
      });
      project.pages.push(back);
    }

    project.pages = C.trimPagesToMax(project.pages, maxPages);
    return project;
  };

  /** Empty starter: cover + one content page, ready to edit like Collage. */
  C.createDefaultZineProject = function createDefaultZineProject(opts) {
    opts = opts || {};
    var style = C.getZineStyle(opts.styleId || 'minimal');
    var title = opts.title || 'Mon zine';
    var project = C.createZineProject({
      title: title,
      format: opts.format || { id: 'a5-booklet-a4' },
      styleId: style.id,
      gapUnits: opts.gapUnits != null ? opts.gapUnits : style.gapUnits,
      export: opts.export,
    });
    var cover = C.createPage({
      type: 'cover',
      layoutId: style.coverLayoutId,
      background: style.paperColor,
    });
    cover = C.applyLayoutTexts(cover, style, title);
    var content = C.createPage({
      type: 'content',
      layoutId: style.contentLayoutIds[0] || 'photo-caption',
      background: style.paperColor,
    });
    content = C.applyLayoutTexts(content, style, title);
    project.pages = [cover, content];
    return project;
  };
})(window.Collage);
