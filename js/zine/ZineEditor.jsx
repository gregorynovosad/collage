window.Collage = window.Collage || {};

(function (C) {
  const { useState, useRef, useEffect } = React;
  const ACCENT = C.ACCENT;
  const GAP_SWATCHES = C.GAP_SWATCHES;

  function LayoutThumb({ layoutId, selected, label, onClick }) {
    const layout = C.getZineLayout(layoutId);
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ padding: 6, borderRadius: 8, border: '1px solid ' + (selected ? ACCENT : 'transparent'), background: selected ? 'oklch(94% 0.03 260)' : 'transparent', cursor: 'pointer' }}
      >
        <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', background: 'oklch(93% 0.005 90)', borderRadius: 3, overflow: 'hidden' }}>
          {(layout.imageSlots || []).map((r, idx) => (
            <div key={idx} style={{ position: 'absolute', left: (r.x * 100) + '%', top: (r.y * 100) + '%', width: (r.w * 100) + '%', height: (r.h * 100) + '%', background: '#fff', border: '1.5px solid oklch(93% 0.005 90)' }} />
          ))}
        </div>
        <div style={{ fontSize: 10.5, marginTop: 5, color: 'oklch(40% 0.01 90)', textAlign: 'center', lineHeight: 1.2 }}>{label}</div>
      </button>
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
          background: selected ? 'oklch(94% 0.03 260)' : 'transparent',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.4 : 1,
        }}
      >
        <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', background: 'oklch(93% 0.005 90)', borderRadius: 3, overflow: 'hidden', display: 'flex' }}>
          <div style={{ flex: 1, background: '#fff', borderRight: '1.5px dashed oklch(80% 0.01 90)' }} />
          <div style={{ flex: 1, background: '#fff' }} />
        </div>
        <div style={{ fontSize: 10.5, marginTop: 5, color: 'oklch(40% 0.01 90)', textAlign: 'center', lineHeight: 1.2 }}>{label}</div>
      </button>
    );
  }

  function ZineEditor({ lang, onLangChange, modeSwitch, project, setProject, photos, setPhotos, onResetZine }) {
    const t = C.STRINGS[lang];
    const z = t.zine;
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [selectedImageIndex, setSelectedImageIndex] = useState(null);
    const [selectedTextId, setSelectedTextId] = useState(null);
    const [selectedStripPhoto, setSelectedStripPhoto] = useState(null);
    const [exporting, setExporting] = useState(false);
    const [filling, setFilling] = useState(false);
    const [converting, setConverting] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [printOpen, setPrintOpen] = useState(false);
    const fileInputRef = useRef(null);
    const pendingSlotRef = useRef(null);
    const photoDimsRef = useRef({});
    const [, setDimsTick] = useState(0);

    const page = project.pages[selectedIndex] || project.pages[0];
    const style = C.getZineStyle('minimal');
    const layoutIds = C.layoutsForStyle('minimal');
    const formatId = project.format.id;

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

    const selectedText = page && (page.texts || []).find(tx => tx.id === selectedTextId);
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
      const dims = selectedPhotoId ? photoDimsRef.current[selectedPhotoId] : null;
      if (dims && selectedFrame && project.format) {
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

    const updateText = (patch) => {
      updatePage(selectedIndex, (p) => {
        const texts = (p.texts || []).map(tx => tx.id === selectedTextId ? Object.assign({}, tx, patch) : tx);
        return Object.assign({}, p, { texts: texts });
      });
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
        if (mechanic === 'onesheet') await C.exportOneSheetA4Pdf(project, photos);
        else if (mechanic === 'imposed') await C.exportImposedPdf(project, photos);
        else await C.exportSequentialPdf(project, photos);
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
      setSelectedStripPhoto(null);
    };

    return (
      <div className="app-shell">
        <input type="file" accept="image/*" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleFilesSelected} />

        <div className="app-header">
          <div className="app-title">{z.appName}</div>
          {modeSwitch}
          <button type="button" onClick={onReset} className="app-btn" style={{ padding: '6px 10px', fontSize: 12 }}>{z.newZine}</button>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', border: '1px solid oklch(88% 0.005 90)', borderRadius: 6, overflow: 'hidden' }}>
            <button onClick={() => onLangChange('fr')} style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'fr' ? 700 : 400, border: 'none', background: lang === 'fr' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'fr' ? ACCENT : 'inherit', cursor: 'pointer' }}>FR</button>
            <button onClick={() => onLangChange('ja')} style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'ja' ? 700 : 400, border: 'none', borderLeft: '1px solid oklch(88% 0.005 90)', background: lang === 'ja' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'ja' ? ACCENT : 'inherit', cursor: 'pointer' }}>日本語</button>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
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
              <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
                {z.customWidth}
                <input className="app-select" type="number" min="50" max="500" value={project.format.widthMm} onChange={e => setProject(prev => Object.assign({}, prev, { format: C.resolveZineFormat({ id: 'custom-flat', widthMm: parseFloat(e.target.value) || 148, heightMm: prev.format.heightMm }) }))} style={{ width: 72 }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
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
          <div style={{ padding: '4px 20px', fontSize: 11, color: 'oklch(55% 0.01 90)', background: 'oklch(98.5% 0.003 90)', borderBottom: '1px solid oklch(92% 0.005 90)', flexShrink: 0 }}>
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
          <div style={{ width: 230, flexShrink: 0, background: '#fff', borderRight: '1px solid oklch(90% 0.005 90)', padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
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
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(58% 0.01 90)', marginBottom: 6 }}>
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
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(58% 0.01 90)', marginBottom: 6 }}>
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
                <div style={{ fontSize: 11, color: 'oklch(55% 0.01 90)', lineHeight: 1.4, marginTop: 6 }}>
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
                  <label style={{ flex: 1, fontSize: 11, color: 'oklch(50% 0.01 90)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {z.marginLabel}
                    <input className="app-input" type="number" min="0" max="30" value={project.export.marginMm} onChange={e => setProject(prev => Object.assign({}, prev, { export: Object.assign({}, prev.export, { marginMm: parseFloat(e.target.value) || 0 }) }))} />
                  </label>
                  <label style={{ flex: 1, fontSize: 11, color: 'oklch(50% 0.01 90)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {z.bleedLabel}
                    <input className="app-input" type="number" min="0" max="10" value={project.export.bleedMm} onChange={e => setProject(prev => Object.assign({}, prev, { export: Object.assign({}, prev.export, { bleedMm: parseFloat(e.target.value) || 0 }) }))} />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="app-photo-strip">
              <button onClick={addPhotosToStrip} disabled={converting} title={converting ? z.converting : undefined} style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 8, border: '1.5px dashed oklch(75% 0.01 90)', background: '#fff', color: 'oklch(50% 0.01 90)', fontSize: converting ? 11 : 22, cursor: converting ? 'default' : 'pointer' }}>{converting ? z.converting : '+'}</button>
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
              selectedIndex={selectedIndex}
              onSelect={(i) => { setSelectedIndex(i); setSelectedImageIndex(null); setSelectedTextId(null); }}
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
                selectedImageIndex={selectedImageIndex}
                selectedTextId={selectedTextId}
                onSelectImage={setSelectedImageIndex}
                onSelectText={setSelectedTextId}
                onUpdateImage={onUpdateImage}
                onUpdateFrame={onUpdateFrame}
                onAssignPhoto={onAssignPhoto}
                onAddPhotoFile={onAddPhotoFile}
                selectedStripPhoto={selectedStripPhoto}
                onClearStripPhoto={() => setSelectedStripPhoto(null)}
              />
            )}
          </div>

          <div className="app-side-panel-right">
            <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid oklch(90% 0.005 90)' }}>
              <div className="app-panel-header">{z.pageBackground}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[style.paperColor].concat(GAP_SWATCHES).filter((c, i, arr) => arr.indexOf(c) === i).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updatePage(selectedIndex, p => Object.assign({}, p, { background: c }))}
                    style={{ width: 30, height: 30, borderRadius: 6, border: page && page.background === c ? '2px solid ' + ACCENT : '1px solid oklch(85% 0.005 90)', background: c, cursor: 'pointer' }}
                  />
                ))}
                <input
                  type="color"
                  value={(page && page.background) || '#ffffff'}
                  onChange={e => updatePage(selectedIndex, p => Object.assign({}, p, { background: e.target.value }))}
                  style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid oklch(85% 0.005 90)', cursor: 'pointer' }}
                />
              </div>
            </div>
            <div className="app-panel-header">{selectedImageIndex != null ? z.imageSettings : (selectedText ? z.textSettings : t.cellSettingsHeader)}</div>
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
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                      {z.borderWidthLabel}
                      <input
                        type="range" min="0.5" max="6" step="0.1"
                        value={selectedFrame.borderWidthMm || 1.2}
                        onChange={e => onUpdateFrameBorder(selectedImageIndex, { borderWidthMm: parseFloat(e.target.value) })}
                      />
                    </label>
                    <div>
                      <div style={{ fontSize: 12.5, color: 'oklch(45% 0.01 90)', marginBottom: 6 }}>{z.borderColorLabel}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {['#000000'].concat(GAP_SWATCHES).filter((c, i, arr) => arr.indexOf(c) === i).map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onUpdateFrameBorder(selectedImageIndex, { borderColor: c })}
                            style={{ width: 30, height: 30, borderRadius: 6, border: (selectedFrame.borderColor || '#000000') === c ? '2px solid ' + ACCENT : '1px solid oklch(85% 0.005 90)', background: c, cursor: 'pointer' }}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedFrame.borderColor || '#000000'}
                          onChange={e => onUpdateFrameBorder(selectedImageIndex, { borderColor: e.target.value })}
                          style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid oklch(85% 0.005 90)', cursor: 'pointer' }}
                        />
                      </div>
                    </div>
                  </>
                )}
                {selectedImage && selectedImage.photoId ? (
                  <>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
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
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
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
                    <div style={{ fontSize: 11.5, color: 'oklch(55% 0.01 90)', lineHeight: 1.5 }}>{z.frameHint}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={() => onAddPhotoFile(selectedImageIndex)} className="app-btn" style={{ flex: 1 }}>{t.replace}</button>
                      <button type="button" onClick={() => onUpdateImage(selectedImageIndex, { panX: 0, panY: 0, zoom: 1, rot: 0 })} className="app-btn" style={{ flex: 1 }}>{t.reset}</button>
                    </div>
                    {selectedImageIndex === 0 && (canOfferSpread || isSpreadActive) && (
                      <div style={{ borderTop: '1px solid oklch(90% 0.005 90)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <button
                          type="button"
                          className="app-btn"
                          onClick={onToggleSpread}
                          style={isSpreadActive ? { borderColor: ACCENT, color: ACCENT } : undefined}
                        >{isSpreadActive ? z.spreadOff : z.spreadOn}</button>
                        <div style={{ fontSize: 11.5, color: 'oklch(55% 0.01 90)', lineHeight: 1.5 }}>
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
                  <div style={{ fontSize: 11.5, color: 'oklch(55% 0.01 90)', lineHeight: 1.5 }}>{z.frameHintEmpty}</div>
                )}
                <button type="button" className="app-btn" onClick={() => onResetFrame(selectedImageIndex)}>{z.resetFrame}</button>
              </div>
            ) : selectedText ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                  {z.textContent}
                  <textarea value={selectedText.content} onChange={e => updateText({ content: e.target.value })} rows={3} className="app-input" style={{ resize: 'vertical', width: '100%' }} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                  {z.textSize}
                  <input type="range" min="8" max="36" value={selectedText.fontSizePx || 14} onChange={e => updateText({ fontSizePx: parseInt(e.target.value, 10) })} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                  {z.textColor}
                  <input type="color" value={selectedText.color || '#222222'} onChange={e => updateText({ color: e.target.value })} style={{ width: 30, height: 30, border: '1px solid oklch(85% 0.005 90)', borderRadius: 6, cursor: 'pointer', padding: 0 }} />
                </label>
                <button type="button" className="app-btn-danger" onClick={() => updateText({ content: '' })}>{z.clearText}</button>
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
              style={{ background: '#fff', borderRadius: 10, width: mechanic === 'sequential' ? 'min(720px, 100%)' : 'min(900px, 100%)', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 8px 40px rgba(0,0,0,0.25)' }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid oklch(90% 0.005 90)' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{z.preview}</div>
                <div style={{ flex: 1 }} />
                <button type="button" className="app-btn" onClick={() => setShowPreview(false)}>{z.closePreview}</button>
              </div>
              <div style={{ overflow: 'auto', minHeight: 0, flex: 1 }}>
                <C.ZinePreview project={project} photos={photos} lang={lang} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  C.ZineEditor = ZineEditor;
})(window.Collage);
