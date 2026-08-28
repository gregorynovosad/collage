window.Collage = window.Collage || {};

(function (C) {
  const { useState, useRef, useMemo, useEffect } = React;
  const clamp = C.clamp;
  const loadImage = C.loadImage;
  const computeExportSize = C.computeExportSize;
  const TEMPLATES = C.TEMPLATES;
  const FORMATS = C.FORMATS;
  const GAP_SWATCHES = C.GAP_SWATCHES;
  const ACCENT = C.ACCENT;
  const drawImageSlot = C.drawImageSlot;
  const rectToPixels = C.rectToPixels;
  const photoTransformStyle = C.photoTransformStyle;
  const defaultAssignment = C.defaultAssignment;

  function CollageApp({ lang, onLangChange, modeSwitch }) {
    const t = C.STRINGS[lang];
    const [templateId, setTemplateId] = useState('grid4');
    const [formatId, setFormatId] = useState('square');
    const [exportFormat, setExportFormat] = useState('png');
    const [gapUnits, setGapUnits] = useState(8);
    const [gapColor, setGapColor] = useState('#ffffff');
    const [photos, setPhotos] = useState([]);
    const [assignments, setAssignments] = useState({});
    const [selectedCell, setSelectedCell] = useState(null);
    const [selectedStripPhoto, setSelectedStripPhoto] = useState(null);
    const [exporting, setExporting] = useState(false);
    const [converting, setConverting] = useState(false);
    const [hasLoadedSave, setHasLoadedSave] = useState(false);

    const fileInputRef = useRef(null);
    const cellRefs = useRef({});
    const pendingCellIndexRef = useRef(null);
    const photosRef = useRef(photos);

    const tmpl = useMemo(() => C.getTemplate(templateId), [templateId]);
    const format = useMemo(() => C.getFormat(formatId), [formatId]);
    const gapPct = gapUnits / 1000;

    useEffect(() => {
      document.title = t.appName;
    }, [lang, t.appName]);

    useEffect(() => {
      photosRef.current = photos;
    }, [photos]);

    // Load the last-saved Collage project once on mount (and again whenever this
    // component remounts, e.g. after switching away to Zine mode and back).
    useEffect(() => {
      let cancelled = false;
      C.dbGet('collage', 'current').then(saved => {
        if (cancelled) return;
        if (saved) {
          const restoredPhotos = (saved.photos || []).map(p => ({ id: p.id, url: URL.createObjectURL(p.blob), file: p.blob }));
          C.seedIdCounters(restoredPhotos.map(p => p.id), [], []);
          setTemplateId(saved.templateId || 'grid4');
          setFormatId(saved.formatId || 'square');
          setExportFormat(saved.exportFormat || 'png');
          setGapUnits(saved.gapUnits != null ? saved.gapUnits : 8);
          setGapColor(saved.gapColor || '#ffffff');
          setPhotos(restoredPhotos);
          setAssignments(saved.assignments || {});
        }
        setHasLoadedSave(true);
      });
      return () => { cancelled = true; };
    }, []);

    // Debounced autosave: waits for the load above to finish first, so the
    // initial empty state can never race ahead and overwrite a real save.
    useEffect(() => {
      if (!hasLoadedSave) return;
      const save = () => {
        C.dbPut('collage', 'current', {
          templateId, formatId, exportFormat, gapUnits, gapColor, assignments,
          photos: photos.map(p => ({ id: p.id, blob: p.file })),
          savedAt: Date.now(),
        });
      };
      const timer = setTimeout(save, 800);
      const onHide = () => {
        if (document.visibilityState === 'hidden') {
          clearTimeout(timer);
          save();
        }
      };
      document.addEventListener('visibilitychange', onHide);
      return () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', onHide);
      };
    }, [hasLoadedSave, templateId, formatId, exportFormat, gapUnits, gapColor, photos, assignments]);

    // Revoke every object URL this instance created when it unmounts (e.g. switching to Zine mode).
    useEffect(() => {
      return () => {
        (photosRef.current || []).forEach(p => {
          if (p && p.url) try { URL.revokeObjectURL(p.url); } catch (e) { /* ignore */ }
        });
      };
    }, []);

    const addPhotosClick = () => {
      pendingCellIndexRef.current = null;
      fileInputRef.current && fileInputRef.current.click();
    };

    const handleFilesSelected = async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      const pending = pendingCellIndexRef.current;
      pendingCellIndexRef.current = null;

      setConverting(true);
      try {
        const newPhotos = [];
        for (let i = 0; i < files.length; i++) {
          const prepared = await C.prepareIngestPhoto(files[i]);
          newPhotos.push({ id: C.nextPhotoId(), url: URL.createObjectURL(prepared), file: prepared });
        }

        setPhotos(prev => [...prev, ...newPhotos]);
        setAssignments(prev => {
          const next = { ...prev };
          if (pending != null) {
            next[pending] = defaultAssignment(newPhotos[0].id);
          } else {
            let ni = 0;
            for (let i = 0; i < tmpl.slots.length && ni < newPhotos.length; i++) {
              if (!next[i]) { next[i] = defaultAssignment(newPhotos[ni].id); ni++; }
            }
          }
          return next;
        });
        if (pending != null) setSelectedCell(pending);
      } finally {
        setConverting(false);
      }
    };

    const selectTemplate = (id) => {
      const newTmpl = C.getTemplate(id);
      setTemplateId(id);
      setAssignments(prev => {
        const assignedIds = new Set(Object.values(prev).map(a => a.photoId));
        const unassigned = photos.filter(p => !assignedIds.has(p.id));
        const next = { ...prev };
        let ni = 0;
        for (let i = 0; i < newTmpl.slots.length && ni < unassigned.length; i++) {
          if (!next[i]) { next[i] = defaultAssignment(unassigned[ni].id); ni++; }
        }
        return next;
      });
    };

    const assignPhoto = (index, photoId) => {
      setAssignments(prev => ({ ...prev, [index]: defaultAssignment(photoId) }));
      setSelectedCell(index);
    };

    const clearCell = (index) => {
      setAssignments(prev => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setSelectedCell(prev => (prev === index ? null : prev));
    };

    const onCellClick = (i) => {
      const a = assignments[i];
      if (a && a.photoId) {
        setSelectedCell(prev => (prev === i ? null : i));
        return;
      }
      if (selectedStripPhoto) {
        assignPhoto(i, selectedStripPhoto);
        setSelectedStripPhoto(null);
        return;
      }
      pendingCellIndexRef.current = i;
      fileInputRef.current && fileInputRef.current.click();
    };

    const onCellDrop = async (i, e) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        const file = e.dataTransfer.files[0];
        setConverting(true);
        try {
          const prepared = await C.prepareIngestPhoto(file);
          const photo = { id: C.nextPhotoId(), url: URL.createObjectURL(prepared), file: prepared };
          setPhotos(prev => [...prev, photo]);
          assignPhoto(i, photo.id);
        } finally {
          setConverting(false);
        }
        return;
      }
      const id = e.dataTransfer.getData('text/plain');
      if (id) assignPhoto(i, id);
    };

    const startDrag = (index, e) => {
      const a = assignments[index];
      if (!a) return;
      e.preventDefault();
      const cellEl = cellRefs.current[index];
      if (!cellEl) return;
      const rect = cellEl.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const startPan = { x: a.panX, y: a.panY };
      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / rect.width;
        const dy = (ev.clientY - startY) / rect.height;
        setAssignments(prev => ({
          ...prev,
          [index]: { ...prev[index], panX: clamp(startPan.x + dx, -0.6, 0.6), panY: clamp(startPan.y + dy, -0.6, 0.6) },
        }));
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const onWheelZoom = (index, e) => {
      const a = assignments[index];
      if (!a) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.06 : 0.06;
      setAssignments(prev => ({
        ...prev,
        [index]: { ...prev[index], zoom: clamp(prev[index].zoom + delta, 0.25, 4) },
      }));
    };

    const removePhoto = (id) => {
      setPhotos(prev => {
        const removed = prev.find(x => x.id === id);
        if (removed && removed.url) try { URL.revokeObjectURL(removed.url); } catch (e) { /* ignore */ }
        return prev.filter(x => x.id !== id);
      });
      setAssignments(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(k => { if (next[k].photoId === id) delete next[k]; });
        return next;
      });
      setSelectedStripPhoto(prev => (prev === id ? null : prev));
    };

    const onZoomChange = (e) => {
      const i = selectedCell;
      const v = parseFloat(e.target.value);
      setAssignments(prev => ({ ...prev, [i]: { ...prev[i], zoom: v } }));
    };

    const onRotChange = (e) => {
      const i = selectedCell;
      const v = parseFloat(e.target.value);
      setAssignments(prev => ({ ...prev, [i]: { ...prev[i], rot: v } }));
    };

    const replaceSelected = () => {
      pendingCellIndexRef.current = selectedCell;
      fileInputRef.current && fileInputRef.current.click();
    };

    const resetSelected = () => {
      const i = selectedCell;
      setAssignments(prev => ({ ...prev, [i]: { ...prev[i], panX: 0, panY: 0, zoom: 1, rot: 0 } }));
    };

    const removeSelected = () => clearCell(selectedCell);

    const exportImage = async () => {
      setExporting(true);
      await new Promise(r => setTimeout(r, 20));
      try {
        const size = computeExportSize(format);
        const canvas = document.createElement('canvas');
        canvas.width = size.w;
        canvas.height = size.h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = gapColor;
        ctx.fillRect(0, 0, size.w, size.h);
        const gp = gapUnits / 1000;
        for (let i = 0; i < tmpl.slots.length; i++) {
          const rect = tmpl.slots[i];
          const a = assignments[i];
          const photo = a && a.photoId ? photos.find(p => p.id === a.photoId) : null;
          if (!photo) continue;
          const img = await loadImage(photo.url);
          const cell = rectToPixels(rect, size.w, size.h, gp);
          drawImageSlot(ctx, img, a, cell);
        }
        const mime = exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
        const url = canvas.toDataURL(mime, 0.92);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'collage.' + (exportFormat === 'jpg' ? 'jpg' : 'png');
        link.click();
      } finally {
        setExporting(false);
      }
    };

    const selCell = selectedCell != null ? assignments[selectedCell] : null;
    const hasSelection = !!selCell;
    const outerAspect = format.ratio;

    return (
      <div className="app-shell">

        <input type="file" accept="image/*" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleFilesSelected} />

        <div className="app-header">
          <div className="app-title">{t.appName}</div>
          {modeSwitch}
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', border: '1px solid oklch(88% 0.005 90)', borderRadius: 6, overflow: 'hidden' }}>
            <button
              onClick={() => onLangChange('fr')}
              style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'fr' ? 700 : 400, border: 'none', background: lang === 'fr' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'fr' ? ACCENT : 'inherit', cursor: 'pointer' }}
            >FR</button>
            <button
              onClick={() => onLangChange('ja')}
              style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'ja' ? 700 : 400, border: 'none', borderLeft: '1px solid oklch(88% 0.005 90)', background: lang === 'ja' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'ja' ? ACCENT : 'inherit', cursor: 'pointer' }}
            >日本語</button>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
            {t.formatLabel}
            <select value={formatId} onChange={e => setFormatId(e.target.value)} className="app-select">
              {FORMATS.map(f => <option key={f.id} value={f.id}>{t.formats[f.id]}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
            {t.fileLabel}
            <select value={exportFormat} onChange={e => setExportFormat(e.target.value)} className="app-select">
              <option value="png">PNG</option>
              <option value="jpg">JPG</option>
            </select>
          </label>
          <button className="export-btn app-btn-primary" onClick={exportImage} disabled={exporting} style={{ cursor: exporting ? 'default' : 'pointer' }}>
            {exporting ? t.exporting : t.export}
          </button>
        </div>

        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>

          <div style={{ width: 230, flexShrink: 0, background: '#fff', borderRight: '1px solid oklch(90% 0.005 90)', padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div className="app-panel-header">{t.templatesHeader}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {TEMPLATES.map(tp => (
                  <button
                    key={tp.id}
                    onClick={() => selectTemplate(tp.id)}
                    style={{ padding: 6, borderRadius: 8, border: '1px solid ' + (tp.id === templateId ? ACCENT : 'transparent'), background: tp.id === templateId ? 'oklch(94% 0.03 260)' : 'transparent', cursor: 'pointer' }}
                  >
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', background: 'oklch(93% 0.005 90)', borderRadius: 3, overflow: 'hidden' }}>
                      {tp.slots.map((r, idx) => (
                        <div key={idx} style={{ position: 'absolute', left: (r.x * 100) + '%', top: (r.y * 100) + '%', width: (r.w * 100) + '%', height: (r.h * 100) + '%', background: '#fff', border: '1.5px solid oklch(93% 0.005 90)' }} />
                      ))}
                    </div>
                    <div style={{ fontSize: 10.5, marginTop: 5, color: 'oklch(40% 0.01 90)', textAlign: 'center' }}>{t.templates[tp.id]}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', marginBottom: 10 }}>{t.spacingHeader}</div>
              <input type="range" min="0" max="40" value={gapUnits} onChange={e => setGapUnits(parseInt(e.target.value, 10))} style={{ width: '100%' }} />
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', marginBottom: 10 }}>{t.bgColorHeader}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {GAP_SWATCHES.map(c => (
                  <button key={c} onClick={() => setGapColor(c)} style={{ width: 30, height: 30, borderRadius: 6, border: gapColor === c ? '2px solid ' + ACCENT : '1px solid oklch(85% 0.005 90)', background: c, cursor: 'pointer' }} />
                ))}
                <input type="color" value={gapColor} onChange={e => setGapColor(e.target.value)} style={{ width: 30, height: 30, padding: 0, borderRadius: 6, border: '1px solid oklch(85% 0.005 90)', cursor: 'pointer' }} />
              </div>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="app-photo-strip">
              <button onClick={addPhotosClick} disabled={converting} title={converting ? t.converting : undefined} style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 8, border: '1.5px dashed oklch(75% 0.01 90)', background: '#fff', color: 'oklch(50% 0.01 90)', fontSize: 22, cursor: converting ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{converting ? <span className="app-spinner" /> : '+'}</button>
              {photos.map(p => (
                <div
                  key={p.id}
                  draggable="true"
                  onDragStart={e => e.dataTransfer.setData('text/plain', p.id)}
                  onClick={() => setSelectedStripPhoto(prev => (prev === p.id ? null : p.id))}
                  style={{ position: 'relative', flexShrink: 0, width: 56, height: 56, borderRadius: 8, cursor: 'pointer', outline: selectedStripPhoto === p.id ? '2.5px solid ' + ACCENT : '2.5px solid transparent', outlineOffset: 2 }}
                >
                  <img src={p.url} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 7 }} />
                  <button
                    onClick={e => { e.stopPropagation(); removePhoto(p.id); }}
                    style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', background: 'oklch(30% 0.01 90)', color: '#fff', border: 'none', fontSize: 11, lineHeight: 1, cursor: 'pointer' }}
                  >×</button>
                </div>
              ))}
              {photos.length === 0 && (
                <div style={{ fontSize: 12.5, color: 'oklch(55% 0.01 90)' }}>{t.addPhotosPrompt}</div>
              )}
            </div>

            <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28, overflow: 'auto' }}>
              <div style={{ position: 'relative', width: '100%', height: '100%', maxWidth: outerAspect >= 1 ? '100%' : (outerAspect * 100) + '%', aspectRatio: String(outerAspect), background: gapColor, boxShadow: '0 2px 24px rgba(0,0,0,0.12)', borderRadius: 4, overflow: 'hidden' }}>
                {tmpl.slots.map((rect, i) => {
                  const a = assignments[i];
                  const photo = a && a.photoId ? photos.find(p => p.id === a.photoId) : null;
                  const selected = selectedCell === i;
                  return (
                    <div key={i} style={{ position: 'absolute', left: (rect.x * 100) + '%', top: (rect.y * 100) + '%', width: (rect.w * 100) + '%', height: (rect.h * 100) + '%' }}>
                      <div
                        ref={el => { cellRefs.current[i] = el; }}
                        onPointerDown={e => startDrag(i, e)}
                        onWheel={e => onWheelZoom(i, e)}
                        onClick={() => onCellClick(i)}
                        onDrop={e => onCellDrop(i, e)}
                        onDragOver={e => e.preventDefault()}
                        style={{
                          position: 'absolute', inset: (gapPct * 100) + '%', overflow: 'hidden',
                          background: photo ? gapColor : '#e6e3db',
                          cursor: photo ? 'grab' : 'pointer',
                          outline: selected ? '2.5px solid ' + ACCENT : '2.5px solid transparent',
                          outlineOffset: '-2.5px',
                          borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          touchAction: 'none',
                        }}
                      >
                        {photo && (
                          <div style={{ position: 'absolute', inset: 0, transform: photoTransformStyle(a), transformOrigin: 'center' }}>
                            <img src={photo.url} draggable="false" style={{ width: '100%', height: '100%', objectFit: 'contain', userSelect: 'none', pointerEvents: 'none' }} />
                          </div>
                        )}
                        {!photo && (
                          <div style={{ fontSize: 26, color: 'oklch(65% 0.01 90)', pointerEvents: 'none' }}>+</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ width: 250, flexShrink: 0, background: '#fff', borderLeft: '1px solid oklch(90% 0.005 90)', padding: 16, overflowY: 'auto' }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', marginBottom: 14 }}>{t.cellSettingsHeader}</div>
            {hasSelection ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                  {t.zoomLabel}
                  <input type="range" min="0.25" max="4" step="0.01" value={selCell.zoom} onChange={onZoomChange} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'oklch(45% 0.01 90)' }}>
                  {t.rotationLabel}
                  <input type="range" min="-180" max="180" step="1" value={selCell.rot} onChange={onRotChange} />
                </label>
                <div style={{ fontSize: 11.5, color: 'oklch(55% 0.01 90)', lineHeight: 1.5 }}>{t.dragHint}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={replaceSelected} style={{ flex: 1, padding: 9, borderRadius: 7, border: '1px solid oklch(85% 0.005 90)', background: '#fff', fontSize: 12.5, cursor: 'pointer' }}>{t.replace}</button>
                  <button onClick={resetSelected} style={{ flex: 1, padding: 9, borderRadius: 7, border: '1px solid oklch(85% 0.005 90)', background: '#fff', fontSize: 12.5, cursor: 'pointer' }}>{t.reset}</button>
                </div>
                <button onClick={removeSelected} style={{ padding: 9, borderRadius: 7, border: 'none', background: 'oklch(94% 0.02 25)', color: 'oklch(45% 0.15 25)', fontSize: 12.5, cursor: 'pointer' }}>{t.removePhoto}</button>
              </div>
            ) : (
              <div style={{ fontSize: 12.5, color: 'oklch(55% 0.01 90)', lineHeight: 1.6 }}>{t.noSelectionHint}</div>
            )}
          </div>

        </div>
      </div>
    );
  }

  C.CollageApp = CollageApp;
})(window.Collage);
