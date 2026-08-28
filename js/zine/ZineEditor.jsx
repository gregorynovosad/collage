window.Collage = window.Collage || {};

(function (C) {
  const { useState, useRef, useEffect } = React;
  const ACCENT = C.ACCENT;
  const UI = C.UI;
  const GAP_SWATCHES = C.GAP_SWATCHES;

  function LayoutThumb({ layoutId, selected, label, onClick }) {
    const layout = C.getZineLayout(layoutId);
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ padding: 6, borderRadius: 8, border: '1px solid ' + (selected ? ACCENT : 'transparent'), background: selected ? UI.ACCENT_SOFT : 'transparent', cursor: 'pointer' }}
      >
        <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', background: UI.SURFACE_SUNKEN, borderRadius: 3, overflow: 'hidden' }}>
          {(layout.imageSlots || []).map((r, idx) => (
            <div key={idx} style={{ position: 'absolute', left: (r.x * 100) + '%', top: (r.y * 100) + '%', width: (r.w * 100) + '%', height: (r.h * 100) + '%', background: UI.SURFACE, border: '1.5px solid ' + UI.SURFACE_SUNKEN }} />
          ))}
        </div>
        <div style={{ fontSize: 10.5, marginTop: 5, color: UI.TEXT_DIM, textAlign: 'center', lineHeight: 1.2 }}>{label}</div>
      </button>
    );
  }

  function PaletteDropdown({ palettes, activeId, onSelect, names }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
      if (!open) return;
      const onDocClick = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
      document.addEventListener('mousedown', onDocClick);
      return () => document.removeEventListener('mousedown', onDocClick);
    }, [open]);
    const active = palettes.find(p => p.id === activeId) || palettes[0];
    return (
      <div ref={ref} style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className="app-select"
          style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', cursor: 'pointer', textAlign: 'left' }}
        >
          <span style={{ display: 'flex', gap: 2 }}>
            {active.swatches.slice(0, 5).map((c, i) => (
              <span key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c, border: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }} />
            ))}
          </span>
          <span style={{ flex: 1 }}>{(names && names[active.id]) || active.id}</span>
          <span style={{ fontSize: 10, color: UI.TEXT_MUTED }}>▾</span>
        </button>
        {open && (
          <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, background: UI.SURFACE, border: '1px solid ' + UI.BORDER, borderRadius: 8, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', zIndex: 20, overflow: 'hidden' }}>
            {palettes.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => { onSelect(p.id); setOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 10px', border: 'none', background: p.id === activeId ? UI.ACCENT_SOFT : 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ display: 'flex', gap: 2 }}>
                  {p.swatches.slice(0, 5).map((c, i) => (
                    <span key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c, border: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }} />
                  ))}
                </span>
                <span style={{ fontSize: 12.5 }}>{(names && names[p.id]) || p.id}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  /** Page-level toggle for the 2-page spread, shown alongside the layout thumbnails so it's discoverable without needing a photo assigned first. Greyed out with a title tooltip when the current page can't spread. */
  function SpreadTemplateThumb({ selected, disabled, label, hint, onClick }) {
    return (
      <button
        type="button"
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        title={hint}
        style={{
          padding: 6, borderRadius: 8,
          border: '1px solid ' + (selected ? ACCENT : 'transparent'),
          background: selected ? UI.ACCENT_SOFT : 'transparent',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.4 : 1,
        }}
      >
        <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', background: UI.SURFACE_SUNKEN, borderRadius: 3, overflow: 'hidden', display: 'flex' }}>
          <div style={{ flex: 1, background: UI.SURFACE, borderRight: '1.5px dashed ' + UI.BORDER_DASHED }} />
          <div style={{ flex: 1, background: UI.SURFACE }} />
        </div>
        <div style={{ fontSize: 10.5, marginTop: 5, color: UI.TEXT_DIM, textAlign: 'center', lineHeight: 1.2 }}>{label}</div>
      </button>
    );
  }

  function ZineEditor({ lang, onLangChange, modeSwitch, themeSwitch, project, setProject, photos, setPhotos, bgImages, setBgImages, onResetZine }) {
    const t = C.STRINGS[lang];
    const z = t.zine;
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [selectedImageIndex, setSelectedImageIndex] = useState(null);
    const [selectedTextId, setSelectedTextId] = useState(null);
    const [selectedStickerId, setSelectedStickerId] = useState(null);
    const [stickerCategory, setStickerCategory] = useState(C.STICKER_CATEGORY_ORDER[0]);
    const [selectedStripPhoto, setSelectedStripPhoto] = useState(null);
    const [exporting, setExporting] = useState(false);
    const [filling, setFilling] = useState(false);
    const [converting, setConverting] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [printOpen, setPrintOpen] = useState(false);
    const fileInputRef = useRef(null);
    const bgFileInputRef = useRef(null);
    const pendingSlotRef = useRef(null);
    const photoDimsRef = useRef({});
    const [, setDimsTick] = useState(0);

    const page = project.pages[selectedIndex] || project.pages[0];
    const style = C.getZineStyle('minimal');
    const layoutIds = C.layoutsForStyle('minimal');
    const formatId = project.format.id;

    const [bgPaletteId, setBgPaletteId] = useState(() => {
      const bg = ((page && page.background) || style.paperColor || '').toLowerCase();
      const match = C.BG_PALETTE_CATALOG.find(p => p.swatches.some(c => c.toLowerCase() === bg));
      return match ? match.id : C.BG_PALETTE_CATALOG[0].id;
    });
    const activeBgPalette = C.BG_PALETTE_CATALOG.find(p => p.id === bgPaletteId) || C.BG_PALETTE_CATALOG[0];

    const [bgTab, setBgTab] = useState(() => ((page && page.backgroundImageId) ? 'image' : 'color'));

    useEffect(() => {
      document.title = z.appName;
    }, [lang, z.appName]);

    useEffect(() => {
      if (project.styleId !== 'minimal') {
        setProject(prev => Object.assign({}, prev, { styleId: 'minimal' }));
      }
    }, [project.styleId]);

    useEffect(() => {
      if (project.gapUnits == null) {
        setProject(prev => Object.assign({}, prev, { gapUnits: 0 }));
      }
    }, [project.gapUnits]);

    useEffect(() => {
      const max = C.maxPagesForFormat(project.format);
      var next = selectedIndex;
      if (next >= project.pages.length) next = Math.max(0, project.pages.length - 1);
      if (isFinite(max) && next >= max) next = Math.max(0, max - 1);
      if (next !== selectedIndex) setSelectedIndex(next);
      if (isFinite(max) && project.pages.length > max) {
        setProject(prev => Object.assign({}, prev, { pages: C.repairZineSpreads(C.trimPagesToMax(prev.pages, max), prev.format) }));
      }
    }, [project.format && project.format.id, project.pages.length, selectedIndex]);

    const updatePages = (pages) => {
      setProject(prev => Object.assign({}, prev, { pages: C.repairZineSpreads(pages, prev.format) }));
    };

    const updatePage = (index, updater) => {
      setProject(prev => {
        const pages = prev.pages.slice();
        pages[index] = typeof updater === 'function' ? updater(pages[index]) : updater;
        return Object.assign({}, prev, { pages: pages });
      });
    };

    /** Clears the spread marker (and re-centers pan/zoom) on this page and its facing partner, so neither is left showing half a photo with no match. */
    const unlinkSpread = (index) => {
      const pair = C.spreadPairFor(project.pages, index);
      setProject(prev => {
        const pages = prev.pages.slice();
        const clear = (idx) => {
          if (idx == null || !pages[idx]) return;
          const a = pages[idx].images && pages[idx].images[0];
          if (!a || !a.spread) return;
          const images = Object.assign({}, pages[idx].images);
          images[0] = Object.assign({}, a, { spread: null, panX: 0, panY: 0, zoom: 1, rot: 0 });
          pages[idx] = Object.assign({}, pages[idx], { images: images });
        };
        clear(index);
        if (pair) clear(pair.partnerIndex);
        return Object.assign({}, prev, { pages: pages });
      });
    };

    const maxPages = C.maxPagesForFormat(project.format);
    const atPageLimit = project.pages.length >= maxPages;
    const mechanic = C.mechanicFor(project.format);

    const onAddPage = () => {
      if (project.pages.length >= C.maxPagesForFormat(project.format)) return;
      const layoutId = style.contentLayoutIds[0] || 'photo-caption';
      let newPage = C.createPage({
        type: 'content',
        layoutId: layoutId,
        background: style.paperColor,
      });
      newPage = C.applyLayoutTexts(newPage, style, project.title);
      const pages = project.pages.concat([newPage]);
      updatePages(pages);
      setSelectedIndex(pages.length - 1);
    };

    const onDeletePage = () => {
      if (project.pages.length <= 1) return;
      const pages = project.pages.filter((_, i) => i !== selectedIndex);
      updatePages(pages);
      setSelectedIndex(Math.max(0, selectedIndex - 1));
      setSelectedImageIndex(null);
      setSelectedTextId(null);
      setSelectedStickerId(null);
    };

    const onDuplicatePage = () => {
      if (!page) return;
      if (project.pages.length >= C.maxPagesForFormat(project.format)) return;
      const dup = C.duplicatePage(page);
      const pages = project.pages.slice();
      pages.splice(selectedIndex + 1, 0, dup);
      updatePages(pages);
      setSelectedIndex(selectedIndex + 1);
    };

    const onReorder = (from, to) => {
      updatePages(C.reorderPages(project.pages, from, to));
      setSelectedIndex(to);
    };

    const onChangeLayout = (layoutId) => {
      if (page && page.layoutId !== layoutId && page.images && page.images[0] && page.images[0].spread) {
        unlinkSpread(selectedIndex);
      }
      updatePage(selectedIndex, (p) => {
        let next = Object.assign({}, p, { layoutId: layoutId, imageFrames: undefined });
        next = C.applyLayoutTexts(next, style, project.title);
        const layout = C.getZineLayout(layoutId);
        const images = {};
        Object.keys(p.images || {}).forEach(k => {
          if (parseInt(k, 10) < layout.imageSlots.length) images[k] = p.images[k];
        });
        next.images = images;
        delete next.imageFrames;
        return next;
      });
    };

    const onUpdateFrame = (slotIndex, frame) => {
      const clamped = C.clampImageFrame(frame);
      const isRealResize = !(clamped.x === 0 && clamped.y === 0 && clamped.w === 1 && clamped.h === 1);
      if (isRealResize && slotIndex === 0 && page && page.images && page.images[0] && page.images[0].spread) {
        // A no-op frame (still x0,y0,w1,h1) can fire from a plain click on an empty slot — only a genuine resize should break the spread.
        unlinkSpread(selectedIndex);
      }
      updatePage(selectedIndex, (p) => {
        const imageFrames = Object.assign({}, p.imageFrames);
        imageFrames[slotIndex] = Object.assign({}, imageFrames[slotIndex] || {}, clamped);
        return Object.assign({}, p, { imageFrames: imageFrames });
      });
    };

    const onUpdateFrameBorder = (slotIndex, patch) => {
      updatePage(selectedIndex, (p) => {
        const imageFrames = Object.assign({}, p.imageFrames);
        imageFrames[slotIndex] = Object.assign({}, imageFrames[slotIndex] || {}, patch);
        return Object.assign({}, p, { imageFrames: imageFrames });
      });
    };

    const onResetFrame = (slotIndex) => {
      updatePage(selectedIndex, (p) => {
        if (!p.imageFrames) return p;
        const imageFrames = Object.assign({}, p.imageFrames);
        delete imageFrames[slotIndex];
        delete imageFrames[String(slotIndex)];
        const next = Object.assign({}, p, { imageFrames: imageFrames });
        if (!Object.keys(imageFrames).length) delete next.imageFrames;
        return next;
      });
    };

    const onChangeFormat = (id) => {
      setProject(prev => {
        var format;
        if (id === 'custom-flat') {
          format = C.resolveZineFormat({
            id: 'custom-flat',
            widthMm: prev.format.widthMm || 148,
            heightMm: prev.format.heightMm || 210,
          });
        } else {
          format = C.resolveZineFormat({ id: id });
        }
        var pages = prev.pages;
        var max = C.maxPagesForFormat(format);
        if (pages.length > max) pages = pages.slice(0, max);
        pages = C.repairZineSpreads(pages, format);
        return Object.assign({}, prev, { format: format, pages: pages });
      });
    };

    const onUpdateImage = (slotIndex, patch) => {
      const spreadPartner = slotIndex === 0 && page && page.images && page.images[0] && page.images[0].spread
        ? C.spreadPairFor(project.pages, selectedIndex)
        : null;
      updatePage(selectedIndex, (p) => {
        const images = Object.assign({}, p.images);
        images[slotIndex] = Object.assign({}, images[slotIndex] || C.defaultAssignment(null), patch);
        return Object.assign({}, p, { images: images });
      });
      if (spreadPartner) {
        updatePage(spreadPartner.partnerIndex, (p) => {
          const images = Object.assign({}, p.images);
          images[0] = Object.assign({}, images[0] || C.defaultAssignment(null), patch);
          return Object.assign({}, p, { images: images });
        });
      }
    };

    const onAssignPhoto = (slotIndex, photoId, pageIndex) => {
      const targetIndex = pageIndex != null ? pageIndex : selectedIndex;
      const targetPage = project.pages[targetIndex];
      const existing = slotIndex === 0 && targetPage && targetPage.images && targetPage.images[0];
      if (existing && existing.spread && !existing.photoId) {
        // Empty half of an already-templated spread: fill both sides with the new photo instead of unlinking.
        const pair = C.spreadPairFor(project.pages, targetIndex);
        const fill = { photoId: photoId, panX: 0, panY: 0, zoom: 1, rot: 0 };
        updatePage(targetIndex, (p) => {
          const images = Object.assign({}, p.images);
          images[0] = Object.assign({}, images[0], fill);
          return Object.assign({}, p, { images: images });
        });
        if (pair) {
          updatePage(pair.partnerIndex, (p) => {
            const images = Object.assign({}, p.images);
            images[0] = Object.assign({}, images[0], fill);
            return Object.assign({}, p, { images: images });
          });
        }
        setSelectedIndex(targetIndex);
        setSelectedImageIndex(slotIndex);
        return;
      }
      if (existing && existing.spread) {
        // Replacing a photo already in an active spread is ambiguous — break the link instead of guessing.
        unlinkSpread(targetIndex);
      }
      updatePage(targetIndex, (p) => {
        const images = Object.assign({}, p.images);
        images[slotIndex] = C.defaultAssignment(photoId);
        return Object.assign({}, p, { images: images });
      });
      setSelectedIndex(targetIndex);
      setSelectedImageIndex(slotIndex);
    };

    /** Drop target for dragging a photo from the strip onto a page thumbnail — fills its first empty image slot (or replaces slot 0 if the page is already full). */
    const onDropPhotoOnPage = (pageIndex, photoId) => {
      const targetPage = project.pages[pageIndex];
      if (!targetPage) return;
      const layout = C.getZineLayout(targetPage.layoutId);
      const images = targetPage.images || {};
      let slotIndex = 0;
      for (let i = 0; i < layout.imageSlots.length; i++) {
        if (!images[i] || !images[i].photoId) { slotIndex = i; break; }
      }
      onAssignPhoto(slotIndex, photoId, pageIndex);
    };

    /** Toggles a full-bleed page between a normal single page and a 2-page spread shared with the facing page. Works whether or not a photo is assigned yet, so it can be applied as a page template before filling it in. */
    const onToggleSpread = () => {
      if (!page) return;
      const a0 = page.images && page.images[0];
      if (a0 && a0.spread) {
        unlinkSpread(selectedIndex);
        return;
      }
      const pair = C.spreadPairFor(project.pages, selectedIndex);
      if (!pair) return;
      setProject(prev => {
        const pages = prev.pages.slice();
        const leftIdx = pair.role === 'left' ? selectedIndex : pair.partnerIndex;
        const rightIdx = pair.role === 'left' ? pair.partnerIndex : selectedIndex;
        const src = (pages[selectedIndex].images && pages[selectedIndex].images[0]) || {};
        const shared = { photoId: src.photoId || null, panX: src.panX || 0, panY: src.panY || 0, zoom: src.zoom || 1, rot: src.rot || 0 };
        const setSide = (idx, side) => {
          var base = pages[idx];
          var next = base.layoutId === 'single-full'
            ? Object.assign({}, base)
            : C.applyLayoutTexts(Object.assign({}, base, { layoutId: 'single-full' }), style, prev.title);
          next.images = { 0: Object.assign({}, shared, { spread: side }) };
          delete next.imageFrames;
          pages[idx] = next;
        };
        setSide(leftIdx, 'left');
        setSide(rightIdx, 'right');
        return Object.assign({}, prev, { pages: C.repairZineSpreads(pages, prev.format) });
      });
    };

    const fillEmptySlotsOnPage = (pageObj, photoList, startAt) => {
      const layout = C.getZineLayout(pageObj.layoutId);
      const images = Object.assign({}, pageObj.images);
      let ni = startAt;
      for (let i = 0; i < layout.imageSlots.length && ni < photoList.length; i++) {
        if (!images[i]) {
          images[i] = C.defaultAssignment(photoList[ni].id);
          ni++;
        }
      }
      return { page: Object.assign({}, pageObj, { images: images }), nextIndex: ni };
    };

    const onAddPhotoFile = async (slotIndex, file) => {
      if (file) {
        setConverting(true);
        try {
          const prepared = await C.prepareIngestPhoto(file);
          const photo = { id: C.nextPhotoId(), url: URL.createObjectURL(prepared), file: prepared };
          setPhotos(prev => prev.concat([photo]));
          onAssignPhoto(slotIndex, photo.id);
        } finally {
          setConverting(false);
        }
        return;
      }
      pendingSlotRef.current = slotIndex;
      fileInputRef.current && fileInputRef.current.click();
    };

    const handleFilesSelected = async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      const slot = pendingSlotRef.current;
      pendingSlotRef.current = null;

      setConverting(true);
      let newPhotos;
      try {
        newPhotos = [];
        for (let i = 0; i < files.length; i++) {
          const prepared = await C.prepareIngestPhoto(files[i]);
          newPhotos.push({ id: C.nextPhotoId(), url: URL.createObjectURL(prepared), file: prepared });
        }
      } finally {
        setConverting(false);
      }

      setPhotos(prev => prev.concat(newPhotos));
      const emptySpreadSlot = page && page.images && page.images[0] && page.images[0].spread && !page.images[0].photoId;
      if (slot != null && newPhotos[0]) {
        onAssignPhoto(slot, newPhotos[0].id);
      } else if (emptySpreadSlot && newPhotos[0]) {
        // fillEmptySlotsOnPage below would skip this slot (it already holds a spread placeholder), so route through onAssignPhoto to fill and sync the facing page.
        onAssignPhoto(0, newPhotos[0].id);
      } else if (page) {
        // Fill empty slots on current page like Collage
        setProject(prev => {
          const pages = prev.pages.slice();
          const idx = selectedIndex;
          const filled = fillEmptySlotsOnPage(pages[idx], newPhotos, 0);
          pages[idx] = filled.page;
          return Object.assign({}, prev, { pages: pages });
        });
      }
    };

    const addPhotosToStrip = () => {
      pendingSlotRef.current = null;
      fileInputRef.current && fileInputRef.current.click();
    };

    const removePhoto = (id) => {
      setPhotos(prev => {
        const removed = prev.find(p => p.id === id);
        if (removed && removed.url) try { URL.revokeObjectURL(removed.url); } catch (e) { /* ignore */ }
        return prev.filter(p => p.id !== id);
      });
      setProject(prev => {
        const pages = prev.pages.map(pg => {
          const images = Object.assign({}, pg.images);
          Object.keys(images).forEach(k => {
            if (images[k].photoId === id) delete images[k];
          });
          return Object.assign({}, pg, { images: images });
        });
        return Object.assign({}, prev, { pages: pages });
      });
      setSelectedStripPhoto(prev => (prev === id ? null : prev));
    };

    const addBgImagesToLibrary = () => {
      bgFileInputRef.current && bgFileInputRef.current.click();
    };

    const handleBgFilesSelected = async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      setConverting(true);
      let newBgImages;
      try {
        newBgImages = [];
        for (let i = 0; i < files.length; i++) {
          const prepared = await C.prepareIngestPhoto(files[i]);
          newBgImages.push({ id: C.nextBgImageId(), url: URL.createObjectURL(prepared), file: prepared });
        }
      } finally {
        setConverting(false);
      }
      setBgImages(prev => prev.concat(newBgImages));
    };

    const removeBgImage = (id) => {
      setBgImages(prev => {
        const removed = prev.find(b => b.id === id);
        if (removed && removed.url) try { URL.revokeObjectURL(removed.url); } catch (e) { /* ignore */ }
        return prev.filter(b => b.id !== id);
      });
      setProject(prev => {
        const pages = prev.pages.map(pg => (
          pg.backgroundImageId === id ? Object.assign({}, pg, { backgroundImageId: null }) : pg
        ));
        return Object.assign({}, prev, { pages: pages });
      });
    };

    const selectBgColorTab = () => {
      setBgTab('color');
      if (page && page.backgroundImageId) {
        updatePage(selectedIndex, p => Object.assign({}, p, { backgroundImageId: null }));
      }
    };

    const selectBgImageTab = () => setBgTab('image');

    const selectBgImage = (id) => {
      updatePage(selectedIndex, p => Object.assign({}, p, { backgroundImageId: id }));
    };

    const pickBgColorFromScreen = async () => {
      if (!window.EyeDropper) return;
      try {
        const result = await new window.EyeDropper().open();
        updatePage(selectedIndex, p => Object.assign({}, p, { background: result.sRGBHex, backgroundImageId: null }));
      } catch (e) { /* user cancelled */ }
    };

    const selectedText = page && (page.texts || []).find(tx => tx.id === selectedTextId);
    const selectedSticker = page && (page.stickers || []).find(s => s.id === selectedStickerId);
    const selectedImage = page && selectedImageIndex != null ? page.images[selectedImageIndex] : null;
    const selectedFrame = page && selectedImageIndex != null
      ? C.resolvePageLayout(page, style, project).imageSlots[selectedImageIndex]
      : null;
    const selectedPhotoId = selectedImage && selectedImage.photoId;

    // Lazily cache each photo's natural pixel size so the zoom slider can snap to the "fill frame" level.
    useEffect(() => {
      const photo = selectedPhotoId ? photos.find(p => p.id === selectedPhotoId) : null;
      if (!photo || photoDimsRef.current[photo.id]) return;
      let cancelled = false;
      C.loadImage(photo.url).then(img => {
        if (cancelled) return;
        photoDimsRef.current[photo.id] = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
        setDimsTick(t => t + 1);
      }).catch(() => {});
      return () => { cancelled = true; };
    }, [selectedPhotoId, photos]);

    const zoomSnapTargets = (() => {
      const targets = [1];
      // A full-bleed slot already renders cover-fit (fills edge to edge with no gap) at zoom=1 — see
      // C.pageIsFullBleedSingle / drawImageSlot's 'cover' fit — so there's no separate "fill" zoom to snap to.
      const dims = selectedPhotoId ? photoDimsRef.current[selectedPhotoId] : null;
      if (dims && selectedFrame && project.format && !(page && C.pageIsFullBleedSingle(page))) {
        // A spread photo sits on a virtual frame twice as wide as one page (see C.drawImageSlot) — match that here so "fill" actually means "fills the spread", not just this half.
        const frameWidthMm = selectedFrame.w * project.format.widthMm * (selectedImage && selectedImage.spread ? 2 : 1);
        const frameAspect = frameWidthMm / (selectedFrame.h * project.format.heightMm);
        const imgAspect = dims.w / dims.h;
        const fillZoom = Math.max(imgAspect, frameAspect) / Math.min(imgAspect, frameAspect);
        if (fillZoom > 1.02) targets.push(Math.round(fillZoom * 100) / 100);
      }
      return targets;
    })();

    const isSpreadActive = !!(selectedImage && selectedImage.spread);
    const spreadPair = page ? C.spreadPairFor(project.pages, selectedIndex) : null;
    const canOfferSpread = !!spreadPair && page && C.pageIsFullBleedSingle(page);

    // Page-level spread status, independent of which slot is selected — drives the "Double page" template thumbnail and its helper text.
    const pageSpreadActive = !!(page && page.images && page.images[0] && page.images[0].spread);
    const spreadTemplateDisabled = !pageSpreadActive && !spreadPair;
    const spreadStatusMessage = (() => {
      if (pageSpreadActive) return z.spreadHintActive.replace('{page}', String(spreadPair ? spreadPair.partnerIndex + 1 : ''));
      if (selectedIndex === 0) return z.spreadUnavailableCover;
      if (!spreadPair) return z.spreadUnavailableNoPartner;
      return z.spreadReady.replace('{page}', String(spreadPair.partnerIndex + 1));
    })();

    const onUpdateText = (id, patch) => {
      updatePage(selectedIndex, (p) => {
        const texts = (p.texts || []).map(tx => tx.id === id ? Object.assign({}, tx, patch) : tx);
        return Object.assign({}, p, { texts: texts });
      });
    };

    const onAddText = () => {
      const el = C.createTextElement({
        role: 'custom', content: '', x: 0.2, y: 0.42, w: 0.6, h: 0.16, fontSizePx: 28, align: 'center',
      });
      updatePage(selectedIndex, (p) => Object.assign({}, p, { texts: (p.texts || []).concat([el]) }));
      setSelectedImageIndex(null);
      setSelectedStickerId(null);
      setSelectedTextId(el.id);
    };

    const onDeleteText = (id) => {
      updatePage(selectedIndex, (p) => Object.assign({}, p, { texts: (p.texts || []).filter(tx => tx.id !== id) }));
      setSelectedTextId(null);
    };

    const onAddSticker = (assetId) => {
      const el = C.createStickerElement({ assetId: assetId, pageWidthMm: project.format.widthMm, pageHeightMm: project.format.heightMm });
      updatePage(selectedIndex, (p) => Object.assign({}, p, { stickers: (p.stickers || []).concat([el]) }));
      setSelectedImageIndex(null);
      setSelectedTextId(null);
      setSelectedStickerId(el.id);
    };

    const onUpdateSticker = (id, patch) => {
      updatePage(selectedIndex, (p) => {
        const stickers = (p.stickers || []).map(s => s.id === id ? Object.assign({}, s, patch) : s);
        return Object.assign({}, p, { stickers: stickers });
      });
    };

    const onDeleteSticker = (id) => {
      updatePage(selectedIndex, (p) => Object.assign({}, p, { stickers: (p.stickers || []).filter(s => s.id !== id) }));
      setSelectedStickerId(null);
    };

    const fillZine = async () => {
      if (!photos.length) {
        alert(z.needPhotos);
        return;
      }
      setFilling(true);
      try {
        const analyses = await C.analyzePhotos(photos);
        const max = C.maxPagesForFormat(project.format);
        const generated = C.generateZine({
          title: project.title,
          format: project.format,
          styleId: 'minimal',
          gapUnits: project.gapUnits != null ? project.gapUnits : 0,
          photos: photos,
          analyses: analyses,
          export: project.export,
          maxPages: isFinite(max) ? max : undefined,
        });
        setProject(generated);
        setSelectedIndex(0);
        setSelectedImageIndex(null);
        setSelectedTextId(null);
      } catch (err) {
        console.error(err);
        alert(String(err && err.message ? err.message : err));
      } finally {
        setFilling(false);
      }
    };

    const exportPdf = async () => {
      setExporting(true);
      try {
        if (mechanic === 'onesheet') await C.exportOneSheetA4Pdf(project, photos, bgImages);
        else if (mechanic === 'imposed') await C.exportImposedPdf(project, photos, bgImages);
        else await C.exportSequentialPdf(project, photos, bgImages);
      } catch (err) {
        console.error(err);
        alert(String(err && err.message ? err.message : err));
      } finally {
        setExporting(false);
      }
    };

    const onReset = () => {
      if (!window.confirm(z.newZineConfirm)) return;
      onResetZine();
      setSelectedIndex(0);
      setSelectedImageIndex(null);
      setSelectedTextId(null);
      setSelectedStickerId(null);
      setSelectedStripPhoto(null);
    };

    return (
      <div className="app-shell">
        <input type="file" accept="image/*" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleFilesSelected} />
        <input type="file" accept="image/*" multiple style={{ display: 'none' }} ref={bgFileInputRef} onChange={handleBgFilesSelected} />

        <div className="app-header">
          <div className="app-title">{z.appName}</div>
          {modeSwitch}
          <button type="button" onClick={onReset} className="app-btn" style={{ padding: '6px 10px', fontSize: 12 }}>{z.newZine}</button>
          <div style={{ flex: 1 }} />
          {themeSwitch}
          <div style={{ display: 'flex', border: '1px solid ' + UI.BORDER, borderRadius: 6, overflow: 'hidden' }}>
            <button onClick={() => onLangChange('fr')} style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'fr' ? 700 : 400, border: 'none', background: lang === 'fr' ? UI.ACCENT_SOFT : UI.SURFACE, color: lang === 'fr' ? ACCENT : 'inherit', cursor: 'pointer' }}>FR</button>
            <button onClick={() => onLangChange('ja')} style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'ja' ? 700 : 400, border: 'none', borderLeft: '1px solid ' + UI.BORDER, background: lang === 'ja' ? UI.ACCENT_SOFT : UI.SURFACE, color: lang === 'ja' ? ACCENT : 'inherit', cursor: 'pointer' }}>日本語</button>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: UI.TEXT_FAINT }}>
            {z.formatPresetLabel}
            <select className="app-select" value={formatId} onChange={e => onChangeFormat(e.target.value)}>
              {C.ZINE_PRESET_GROUPS.map(g => (
                <optgroup key={g.key} label={z.presetGroups[g.key]}>
                  {g.ids.map(id => (
                    <option key={id} value={id}>{z.presets[id]}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {project.format.custom && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: UI.TEXT_FAINT }}>
                {z.customWidth}
                <input className="app-select" type="number" min="50" max="500" value={project.format.widthMm} onChange={e => setProject(prev => Object.assign({}, prev, { format: C.resolveZineFormat({ id: 'custom-flat', widthMm: parseFloat(e.target.value) || 148, heightMm: prev.format.heightMm }) }))} style={{ width: 72 }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: UI.TEXT_FAINT }}>
                {z.customHeight}
                <input className="app-select" type="number" min="50" max="500" value={project.format.heightMm} onChange={e => setProject(prev => Object.assign({}, prev, { format: C.resolveZineFormat({ id: 'custom-flat', widthMm: prev.format.widthMm, heightMm: parseFloat(e.target.value) || 210 }) }))} style={{ width: 72 }} />
              </label>
            </>
          )}
          <button type="button" className="app-btn" style={{ padding: '10px 12px', fontSize: 13 }} onClick={() => setShowPreview(true)}>{z.preview}</button>
          <button className="export-btn app-btn-primary" disabled={exporting} onClick={exportPdf} style={{ cursor: exporting ? 'default' : 'pointer' }}>
            {exporting ? z.exportingPdf : z.export}
          </button>
        </div>
        {mechanic !== 'sequential' && (
          <div style={{ padding: '4px 20px', fontSize: 11, color: UI.TEXT_MUTED, background: UI.SURFACE_ALT, borderBottom: '1px solid ' + UI.BORDER_STRONG, flexShrink: 0 }}>
            {z.presetHints[formatId]}
            {mechanic === 'imposed' && (() => {
              const padded = C.paddedPageCount(project.pages.length, project.format);
              const sheets = C.sheetCountFor(project.pages.length, project.format);
              const blanks = padded - project.pages.length;
              return (
                <>
                  {' · '}{project.pages.length}{blanks > 0 ? (' → ' + padded) : ''} {z.pagesLabel}
                  {' · '}{sheets} {sheets > 1 ? z.sheetsLabel : z.sheetLabel}
                </>
              );
            })()}
          </div>
        )}

        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          <div className="app-side-panel" style={{ width: 230, flexShrink: 0, background: UI.SURFACE, borderRight: '1px solid ' + UI.BORDER_STRONG, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="app-panel-header" style={{ marginBottom: 0 }}>{z.titleLabel}</span>
              <input
                className="app-input"
                value={project.title}
                onChange={e => setProject(prev => Object.assign({}, prev, { title: e.target.value }))}
                placeholder={z.titlePlaceholder}
              />
            </label>

            <div>
              <div className="app-panel-header">{z.pageLayout}</div>
              {C.ZINE_LAYOUT_CATEGORY_ORDER.map(cat => {
                const idsInCategory = layoutIds.filter(id => C.getZineLayout(id).category === cat);
                if (!idsInCategory.length) return null;
                return (
                  <div key={cat} style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: UI.TEXT_QUIET, marginBottom: 6 }}>
                      {z.layoutCategories[cat] || cat}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {idsInCategory.map(id => (
                        <LayoutThumb
                          key={id}
                          layoutId={id}
                          selected={page && page.layoutId === id}
                          label={z.layouts[id] || id}
                          onClick={() => onChangeLayout(id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: UI.TEXT_QUIET, marginBottom: 6 }}>
                  {z.spreadCategoryLabel}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <SpreadTemplateThumb
                    selected={pageSpreadActive}
                    disabled={spreadTemplateDisabled}
                    label={z.spreadTemplateLabel}
                    hint={spreadStatusMessage}
                    onClick={onToggleSpread}
                  />
                </div>
                <div style={{ fontSize: 11, color: UI.TEXT_MUTED, lineHeight: 1.4, marginTop: 6 }}>
                  {spreadStatusMessage}
                </div>
              </div>
            </div>

            <div>
              <div className="app-panel-header">{z.spacingHeader}</div>
              <input
                type="range"
                min="0"
                max="40"
                step="1"
                value={project.gapUnits != null ? project.gapUnits : 0}
                onInput={e => setProject(prev => Object.assign({}, prev, { gapUnits: parseInt(e.target.value, 10) || 0 }))}
                onChange={e => setProject(prev => Object.assign({}, prev, { gapUnits: parseInt(e.target.value, 10) || 0 }))}
                onPointerDown={e => e.stopPropagation()}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <button type="button" onClick={() => setPrintOpen(o => !o)} className="app-panel-header" style={{ marginBottom: printOpen ? 8 : 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left', width: '100%' }}>
                {z.printOptions} {printOpen ? '▾' : '▸'}
              </button>
              {printOpen && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <label style={{ flex: 1, fontSize: 11, color: UI.TEXT_FAINT, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {z.marginLabel}
                    <input className="app-input" type="number" min="0" max="30" value={project.export.marginMm} onChange={e => setProject(prev => Object.assign({}, prev, { export: Object.assign({}, prev.export, { marginMm: parseFloat(e.target.value) || 0 }) }))} />
                  </label>
                  <label style={{ flex: 1, fontSize: 11, color: UI.TEXT_FAINT, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {z.bleedLabel}
                    <input className="app-input" type="number" min="0" max="10" value={project.export.bleedMm} onChange={e => setProject(prev => Object.assign({}, prev, { export: Object.assign({}, prev.export, { bleedMm: parseFloat(e.target.value) || 0 }) }))} />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="app-photo-strip">
              <button onClick={addPhotosToStrip} disabled={converting} title={converting ? z.converting : undefined} style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 8, border: '1.5px dashed ' + UI.BORDER_DASHED, background: UI.SURFACE, color: UI.TEXT_FAINT, fontSize: 22, cursor: converting ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{converting ? <span className="app-spinner" /> : '+'}</button>
              {photos.map(p => (
                <div
                  key={p.id}
                  draggable="true"
                  onDragStart={e => e.dataTransfer.setData('text/plain', p.id)}
                  onClick={() => setSelectedStripPhoto(prev => (prev === p.id ? null : p.id))}
                  style={{ position: 'relative', flexShrink: 0, width: 56, height: 56, borderRadius: 8, cursor: 'pointer', outline: selectedStripPhoto === p.id ? '2.5px solid ' + ACCENT : '2.5px solid transparent', outlineOffset: 2 }}
                >
                  <img src={p.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 7 }} />
                  <button onClick={e => { e.stopPropagation(); removePhoto(p.id); }} style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', background: 'oklch(30% 0.01 90)', color: '#fff', border: 'none', fontSize: 11, lineHeight: 1, cursor: 'pointer' }}>×</button>
                </div>
              ))}
              {photos.length === 0 ? (
                <div className="app-muted">{t.addPhotosPrompt}</div>
              ) : (
                <div className="app-muted" style={{ fontSize: 11.5 }}>{photos.length} · {z.photosHint}</div>
              )}
              <div style={{ flex: 1 }} />
              <button type="button" className="app-btn" disabled={filling || !photos.length} onClick={fillZine} style={{ flexShrink: 0 }}>
                {filling ? z.fillingZine : z.fillZine}
              </button>
            </div>

            <C.PageStrip
              pages={project.pages}
              photos={photos}
              bgImages={bgImages}
              selectedIndex={selectedIndex}
              onSelect={(i) => { setSelectedIndex(i); setSelectedImageIndex(null); setSelectedTextId(null); setSelectedStickerId(null); }}
              onAdd={onAddPage}
              onDelete={onDeletePage}
              onDuplicate={onDuplicatePage}
              onReorder={onReorder}
              onDropPhoto={onDropPhotoOnPage}
              canAdd={!atPageLimit}
              pageCountLabel={
                mechanic === 'onesheet'
                  ? (project.pages.length + ' / ' + maxPages)
                  : mechanic === 'imposed'
                    ? (() => {
                        const padded = C.paddedPageCount(project.pages.length, project.format);
                        return padded === project.pages.length ? String(padded) : (project.pages.length + ' → ' + padded);
                      })()
                    : null
              }
              lang={lang}
            />

            {page && (
              <C.PageCanvas
                project={project}
                page={page}
                photos={photos}
                bgImages={bgImages}
                selectedImageIndex={selectedImageIndex}
                selectedTextId={selectedTextId}
                selectedStickerId={selectedStickerId}
                onSelectImage={setSelectedImageIndex}
                onSelectText={setSelectedTextId}
                onSelectSticker={setSelectedStickerId}
                onUpdateImage={onUpdateImage}
                onUpdateFrame={onUpdateFrame}
                onUpdateText={onUpdateText}
                onUpdateSticker={onUpdateSticker}
                onAssignPhoto={onAssignPhoto}
                onAddPhotoFile={onAddPhotoFile}
                selectedStripPhoto={selectedStripPhoto}
                onClearStripPhoto={() => setSelectedStripPhoto(null)}
              />
            )}
          </div>

          <div className="app-side-panel-right">
            <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid ' + UI.BORDER_STRONG }}>
              <div className="app-panel-header">{z.pageBackground}</div>
              <div style={{ display: 'flex', border: '1px solid ' + UI.BORDER, borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={selectBgColorTab}
                  style={{ flex: 1, padding: '6px 10px', fontSize: 12, fontWeight: bgTab === 'color' ? 700 : 400, border: 'none', background: bgTab === 'color' ? UI.ACCENT_SOFT : UI.SURFACE, color: bgTab === 'color' ? ACCENT : 'inherit', cursor: 'pointer' }}
                >{z.bgTabColor}</button>
                <button
                  type="button"
                  onClick={selectBgImageTab}
                  style={{ flex: 1, padding: '6px 10px', fontSize: 12, fontWeight: bgTab === 'image' ? 700 : 400, border: 'none', borderLeft: '1px solid ' + UI.BORDER, background: bgTab === 'image' ? UI.ACCENT_SOFT : UI.SURFACE, color: bgTab === 'image' ? ACCENT : 'inherit', cursor: 'pointer' }}
                >{z.bgTabImage}</button>
              </div>
              {bgTab === 'color' ? (
                <>
                  <label style={{ display: 'block', fontSize: 12.5, color: UI.TEXT_LABEL, marginBottom: 6 }}>{z.paletteLabel}</label>
                  <PaletteDropdown
                    palettes={C.BG_PALETTE_CATALOG}
                    activeId={bgPaletteId}
                    onSelect={setBgPaletteId}
                    names={z.bgPalettes}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    {activeBgPalette.swatches.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updatePage(selectedIndex, p => Object.assign({}, p, { background: c, backgroundImageId: null }))}
                        style={{ width: 30, height: 30, borderRadius: 6, border: page && page.background === c ? '2px solid ' + ACCENT : '1px solid ' + UI.BORDER_SOFT, background: c, cursor: 'pointer' }}
                      />
                    ))}
                    <input
                      type="color"
                      value={(page && page.background) || '#ffffff'}
                      onChange={e => updatePage(selectedIndex, p => Object.assign({}, p, { background: e.target.value, backgroundImageId: null }))}
                      style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid ' + UI.BORDER_SOFT, cursor: 'pointer' }}
                    />
                    {!!window.EyeDropper && (
                      <button
                        type="button"
                        onClick={pickBgColorFromScreen}
                        title={z.eyedropper}
                        style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid ' + UI.BORDER_SOFT, background: UI.SURFACE, color: UI.TEXT_LABEL, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16">
                          <g transform="rotate(45 8 8)">
                            <rect x="6" y="1" width="4" height="10" rx="1.5" fill="currentColor" />
                            <circle cx="8" cy="13" r="2" fill="currentColor" />
                          </g>
                        </svg>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={addBgImagesToLibrary}
                    disabled={converting}
                    title={converting ? z.converting : undefined}
                    style={{ width: 44, height: 44, borderRadius: 6, border: '1.5px dashed ' + UI.BORDER_DASHED, background: UI.SURFACE, color: UI.TEXT_FAINT, fontSize: 20, cursor: converting ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >{converting ? <span className="app-spinner" /> : '+'}</button>
                  {(bgImages || []).map(b => (
                    <div key={b.id} style={{ position: 'relative', width: 44, height: 44 }}>
                      <img
                        src={b.url}
                        alt=""
                        onClick={() => selectBgImage(b.id)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6, cursor: 'pointer', outline: page && page.backgroundImageId === b.id ? '2.5px solid ' + ACCENT : '2.5px solid transparent', outlineOffset: 2 }}
                      />
                      <button
                        onClick={e => { e.stopPropagation(); removeBgImage(b.id); }}
                        style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', background: 'oklch(30% 0.01 90)', color: '#fff', border: 'none', fontSize: 11, lineHeight: 1, cursor: 'pointer' }}
                      >×</button>
                    </div>
                  ))}
                  {(!bgImages || bgImages.length === 0) && (
                    <div className="app-muted" style={{ fontSize: 11.5 }}>{z.bgImageEmptyHint}</div>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              className="app-btn"
              onClick={onAddText}
              style={{ width: '100%', marginBottom: 20 }}
            >{z.addText}</button>
            <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid ' + UI.BORDER_STRONG }}>
              <div className="app-panel-header">{z.stickerLibrary}</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                {C.STICKER_CATEGORY_ORDER.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStickerCategory(cat)}
                    className="app-btn"
                    style={Object.assign({ padding: '5px 9px', fontSize: 11.5 }, stickerCategory === cat ? { borderColor: ACCENT, color: ACCENT } : null)}
                  >{z.stickerCategories[cat] || cat}</button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {((C.STICKER_CATALOG.find(c => c.category === stickerCategory) || {}).assets || []).map(a => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onAddSticker(a.id)}
                    title={a.id}
                    className="app-btn"
                    style={{ padding: 5, aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    dangerouslySetInnerHTML={{ __html: C.stickerMarkup(a, a.tintable ? '#5a5a5a' : undefined) }}
                  />
                ))}
              </div>
            </div>
            <div className="app-panel-header">{selectedImageIndex != null ? z.imageSettings : (selectedText ? z.textSettings : (selectedSticker ? z.stickerSettings : t.cellSettingsHeader))}</div>
            {selectedImageIndex != null && selectedFrame ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <button
                  type="button"
                  className="app-btn"
                  onClick={() => onUpdateFrameBorder(selectedImageIndex, { borderEnabled: !(selectedFrame.frame === 'border') })}
                  style={selectedFrame.frame === 'border' ? { borderColor: ACCENT, color: ACCENT } : undefined}
                >{selectedFrame.frame === 'border' ? z.borderOff : z.borderOn}</button>
                {selectedFrame.frame === 'border' && (
                  <>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                      {z.borderWidthLabel}
                      <input
                        type="range" min="0.5" max="6" step="0.1"
                        value={selectedFrame.borderWidthMm || 1.2}
                        onChange={e => onUpdateFrameBorder(selectedImageIndex, { borderWidthMm: parseFloat(e.target.value) })}
                      />
                    </label>
                    <div>
                      <div style={{ fontSize: 12.5, color: UI.TEXT_LABEL, marginBottom: 6 }}>{z.borderColorLabel}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {['#000000'].concat(GAP_SWATCHES).filter((c, i, arr) => arr.indexOf(c) === i).map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onUpdateFrameBorder(selectedImageIndex, { borderColor: c })}
                            style={{ width: 30, height: 30, borderRadius: 6, border: (selectedFrame.borderColor || '#000000') === c ? '2px solid ' + ACCENT : '1px solid ' + UI.BORDER_SOFT, background: c, cursor: 'pointer' }}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedFrame.borderColor || '#000000'}
                          onChange={e => onUpdateFrameBorder(selectedImageIndex, { borderColor: e.target.value })}
                          style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid ' + UI.BORDER_SOFT, cursor: 'pointer' }}
                        />
                      </div>
                    </div>
                  </>
                )}
                {selectedImage && selectedImage.photoId ? (
                  <>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        {t.zoomLabel}
                        <span style={{ fontVariantNumeric: 'tabular-nums', color: zoomSnapTargets.indexOf(selectedImage.zoom || 1) >= 0 ? ACCENT : undefined, fontWeight: zoomSnapTargets.indexOf(selectedImage.zoom || 1) >= 0 ? 700 : 400 }}>
                          {Math.round((selectedImage.zoom || 1) * 100)}%
                        </span>
                      </span>
                      <input
                        type="range" min="0.25" max="4" step="0.01"
                        list="zine-zoom-snap-ticks"
                        value={selectedImage.zoom || 1}
                        onChange={e => onUpdateImage(selectedImageIndex, { zoom: C.snapToTargets(parseFloat(e.target.value), zoomSnapTargets, 0.05) })}
                      />
                      <datalist id="zine-zoom-snap-ticks">
                        {zoomSnapTargets.map(v => <option key={v} value={v}></option>)}
                      </datalist>
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        {t.rotationLabel}
                        <span style={{ fontVariantNumeric: 'tabular-nums', color: C.ROTATION_SNAP_TARGETS.indexOf(selectedImage.rot || 0) >= 0 ? ACCENT : undefined, fontWeight: C.ROTATION_SNAP_TARGETS.indexOf(selectedImage.rot || 0) >= 0 ? 700 : 400 }}>
                          {Math.round(selectedImage.rot || 0)}°
                        </span>
                      </span>
                      <input
                        type="range" min="-180" max="180" step="1"
                        list="zine-rotation-snap-ticks"
                        value={selectedImage.rot || 0}
                        onChange={e => onUpdateImage(selectedImageIndex, { rot: C.snapRotation(parseFloat(e.target.value)) })}
                      />
                      <datalist id="zine-rotation-snap-ticks">
                        {C.ROTATION_SNAP_TARGETS.map(v => <option key={v} value={v}></option>)}
                      </datalist>
                    </label>
                    <div style={{ fontSize: 11.5, color: UI.TEXT_MUTED, lineHeight: 1.5 }}>{z.frameHint}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={() => onAddPhotoFile(selectedImageIndex)} className="app-btn" style={{ flex: 1 }}>{t.replace}</button>
                      <button type="button" onClick={() => onUpdateImage(selectedImageIndex, { panX: 0, panY: 0, zoom: 1, rot: 0 })} className="app-btn" style={{ flex: 1 }}>{t.reset}</button>
                    </div>
                    {selectedImageIndex === 0 && (canOfferSpread || isSpreadActive) && (
                      <div style={{ borderTop: '1px solid ' + UI.BORDER_STRONG, paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <button
                          type="button"
                          className="app-btn"
                          onClick={onToggleSpread}
                          style={isSpreadActive ? { borderColor: ACCENT, color: ACCENT } : undefined}
                        >{isSpreadActive ? z.spreadOff : z.spreadOn}</button>
                        <div style={{ fontSize: 11.5, color: UI.TEXT_MUTED, lineHeight: 1.5 }}>
                          {isSpreadActive && spreadPair
                            ? z.spreadHintActive.replace('{page}', String(spreadPair.partnerIndex + 1))
                            : z.spreadHint}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      className="app-btn-danger"
                      onClick={() => {
                        if (selectedImageIndex === 0 && page.images[0] && page.images[0].spread) {
                          unlinkSpread(selectedIndex);
                        }
                        updatePage(selectedIndex, (p) => {
                          const images = Object.assign({}, p.images);
                          delete images[selectedImageIndex];
                          return Object.assign({}, p, { images: images });
                        });
                        setSelectedImageIndex(null);
                      }}
                    >{t.removePhoto}</button>
                  </>
                ) : (
                  <div style={{ fontSize: 11.5, color: UI.TEXT_MUTED, lineHeight: 1.5 }}>{z.frameHintEmpty}</div>
                )}
                <button type="button" className="app-btn" onClick={() => onResetFrame(selectedImageIndex)}>{z.resetFrame}</button>
              </div>
            ) : selectedText ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  {z.textContent}
                  <textarea value={selectedText.content} onChange={e => onUpdateText(selectedTextId, { content: e.target.value })} rows={3} className="app-input" style={{ resize: 'vertical', width: '100%' }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  {z.textFont}
                  <select
                    className="app-select"
                    value={selectedText.fontFamily || 'Helvetica, Arial, sans-serif'}
                    onChange={e => onUpdateText(selectedTextId, { fontFamily: e.target.value })}
                  >
                    {C.TEXT_FONT_CATALOG.map(g => (
                      <optgroup key={g.group} label={z.fontGroups[g.group] || g.group}>
                        {g.options.map(o => (
                          <option key={o.id} value={o.css} style={{ fontFamily: o.css }}>{o.label}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                    {z.textSize}
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{selectedText.fontSizePx || 14}px</span>
                  </span>
                  <input type="range" min="8" max="300" value={selectedText.fontSizePx || 14} onChange={e => onUpdateText(selectedTextId, { fontSizePx: parseInt(e.target.value, 10) })} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  {z.textColor}
                  <input type="color" value={selectedText.color || '#222222'} onChange={e => onUpdateText(selectedTextId, { color: e.target.value })} style={{ width: 30, height: 30, border: '1px solid ' + UI.BORDER_SOFT, borderRadius: 6, cursor: 'pointer', padding: 0 }} />
                </label>
                <div>
                  <div style={{ fontSize: 12.5, color: UI.TEXT_LABEL, marginBottom: 6 }}>{z.textAlign}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['left', 'center', 'right'].map(al => (
                      <button
                        key={al}
                        type="button"
                        className="app-btn"
                        onClick={() => onUpdateText(selectedTextId, { align: al })}
                        style={Object.assign({ flex: 1 }, selectedText.align === al ? { borderColor: ACCENT, color: ACCENT } : null)}
                      >{z.alignLabels[al]}</button>
                    ))}
                  </div>
                </div>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                    {t.rotationLabel}
                    <span style={{ fontVariantNumeric: 'tabular-nums', color: C.ROTATION_SNAP_TARGETS.indexOf(selectedText.rot || 0) >= 0 ? ACCENT : undefined, fontWeight: C.ROTATION_SNAP_TARGETS.indexOf(selectedText.rot || 0) >= 0 ? 700 : 400 }}>
                      {Math.round(selectedText.rot || 0)}°
                    </span>
                  </span>
                  <input
                    type="range" min="-180" max="180" step="1"
                    list="zine-text-rotation-snap-ticks"
                    value={selectedText.rot || 0}
                    onChange={e => onUpdateText(selectedTextId, { rot: C.snapRotation(parseFloat(e.target.value)) })}
                  />
                  <datalist id="zine-text-rotation-snap-ticks">
                    {C.ROTATION_SNAP_TARGETS.map(v => <option key={v} value={v}></option>)}
                  </datalist>
                </label>
                <button type="button" className="app-btn" onClick={() => onUpdateText(selectedTextId, { content: '' })}>{z.clearText}</button>
                <button type="button" className="app-btn-danger" onClick={() => onDeleteText(selectedTextId)}>{z.deleteTextBox}</button>
              </div>
            ) : selectedSticker ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {C.getStickerAsset(selectedSticker.assetId) && C.getStickerAsset(selectedSticker.assetId).tintable && (
                  <div>
                    <div style={{ fontSize: 12.5, color: UI.TEXT_LABEL, marginBottom: 6 }}>{z.stickerColor}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {['#000000'].concat(GAP_SWATCHES).filter((c, i, arr) => arr.indexOf(c) === i).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onUpdateSticker(selectedStickerId, { color: c })}
                          style={{ width: 30, height: 30, borderRadius: 6, border: (selectedSticker.color || '#111111') === c ? '2px solid ' + ACCENT : '1px solid ' + UI.BORDER_SOFT, background: c, cursor: 'pointer' }}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedSticker.color || '#111111'}
                        onChange={e => onUpdateSticker(selectedStickerId, { color: e.target.value })}
                        style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid ' + UI.BORDER_SOFT, cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  className="app-btn"
                  onClick={() => onUpdateSticker(selectedStickerId, { flipX: !selectedSticker.flipX })}
                  style={selectedSticker.flipX ? { borderColor: ACCENT, color: ACCENT } : undefined}
                >{selectedSticker.flipX ? z.stickerFlipOff : z.stickerFlipOn}</button>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: UI.TEXT_LABEL }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                    {t.rotationLabel}
                    <span style={{ fontVariantNumeric: 'tabular-nums', color: C.ROTATION_SNAP_TARGETS.indexOf(selectedSticker.rot || 0) >= 0 ? ACCENT : undefined, fontWeight: C.ROTATION_SNAP_TARGETS.indexOf(selectedSticker.rot || 0) >= 0 ? 700 : 400 }}>
                      {Math.round(selectedSticker.rot || 0)}°
                    </span>
                  </span>
                  <input
                    type="range" min="-180" max="180" step="1"
                    list="zine-sticker-rotation-snap-ticks"
                    value={selectedSticker.rot || 0}
                    onChange={e => onUpdateSticker(selectedStickerId, { rot: C.snapRotation(parseFloat(e.target.value)) })}
                  />
                  <datalist id="zine-sticker-rotation-snap-ticks">
                    {C.ROTATION_SNAP_TARGETS.map(v => <option key={v} value={v}></option>)}
                  </datalist>
                </label>
                <button type="button" className="app-btn-danger" onClick={() => onDeleteSticker(selectedStickerId)}>{z.deleteSticker}</button>
              </div>
            ) : (
              <div className="app-muted">{z.noSelectionHint}</div>
            )}
          </div>
        </div>

        {showPreview && (
          <div
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
            onClick={() => setShowPreview(false)}
          >
            <div
              style={{ background: UI.SURFACE, borderRadius: 10, width: mechanic === 'sequential' ? 'min(720px, 100%)' : 'min(900px, 100%)', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 8px 40px rgba(0,0,0,0.25)' }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid ' + UI.BORDER_STRONG }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{z.preview}</div>
                <div style={{ flex: 1 }} />
                <button type="button" className="app-btn" onClick={() => setShowPreview(false)}>{z.closePreview}</button>
              </div>
              <div style={{ overflow: 'auto', minHeight: 0, flex: 1 }}>
                <C.ZinePreview project={project} photos={photos} bgImages={bgImages} lang={lang} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  C.ZineEditor = ZineEditor;
})(window.Collage);
