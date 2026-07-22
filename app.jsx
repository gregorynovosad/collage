const { useState, useRef, useMemo, useEffect } = React;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

const TEMPLATES = [
  { id: 'single', slots: [{ x: 0, y: 0, w: 1, h: 1 }] },
  { id: 'split-h', slots: [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: 1 }] },
  { id: 'split-v', slots: [{ x: 0, y: 0, w: 1, h: .5 }, { x: 0, y: .5, w: 1, h: .5 }] },
  { id: 'trio-col', slots: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
  { id: 'trio-row', slots: [{ x: 0, y: 0, w: 1, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 1, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 1, h: 1 / 3 }] },
  { id: 'big-left', slots: [{ x: 0, y: 0, w: .62, h: 1 }, { x: .62, y: 0, w: .38, h: .5 }, { x: .62, y: .5, w: .38, h: .5 }] },
  { id: 'big-top', slots: [{ x: 0, y: 0, w: 1, h: .6 }, { x: 0, y: .6, w: .5, h: .4 }, { x: .5, y: .6, w: .5, h: .4 }] },
  { id: 'grid4', slots: [{ x: 0, y: 0, w: .5, h: .5 }, { x: .5, y: 0, w: .5, h: .5 }, { x: 0, y: .5, w: .5, h: .5 }, { x: .5, y: .5, w: .5, h: .5 }] },
  { id: 'hero-strip', slots: [{ x: 0, y: 0, w: 1, h: .55 }, { x: 0, y: .55, w: 1 / 3, h: .45 }, { x: 1 / 3, y: .55, w: 1 / 3, h: .45 }, { x: 2 / 3, y: .55, w: 1 / 3, h: .45 }] },
  { id: 'quad-row', slots: [{ x: 0, y: 0, w: .25, h: 1 }, { x: .25, y: 0, w: .25, h: 1 }, { x: .5, y: 0, w: .25, h: 1 }, { x: .75, y: 0, w: .25, h: 1 }] },
  {
    id: 'five-grid', slots: [
      { x: 0, y: 0, w: .5, h: .5 }, { x: .5, y: 0, w: .5, h: .5 },
      { x: 0, y: .5, w: 1 / 3, h: .5 }, { x: 1 / 3, y: .5, w: 1 / 3, h: .5 }, { x: 2 / 3, y: .5, w: 1 / 3, h: .5 },
    ],
  },
  {
    id: 'grid6', slots: [
      { x: 0, y: 0, w: 1 / 3, h: .5 }, { x: 1 / 3, y: 0, w: 1 / 3, h: .5 }, { x: 2 / 3, y: 0, w: 1 / 3, h: .5 },
      { x: 0, y: .5, w: 1 / 3, h: .5 }, { x: 1 / 3, y: .5, w: 1 / 3, h: .5 }, { x: 2 / 3, y: .5, w: 1 / 3, h: .5 },
    ],
  },
];

const FORMATS = [
  { id: 'square', ratio: 1 },
  { id: 'portrait', ratio: 3 / 4 },
  { id: 'landscape', ratio: 4 / 3 },
  { id: 'story', ratio: 9 / 16 },
  { id: 'a4p', ratio: 210 / 297, print: { w: 2480, h: 3508 } },
  { id: 'a4l', ratio: 297 / 210, print: { w: 3508, h: 2480 } },
  { id: 'a5p', ratio: 148 / 210, print: { w: 1748, h: 2480 } },
  { id: 'a5l', ratio: 210 / 148, print: { w: 2480, h: 1748 } },
];

const GAP_SWATCHES = ['#ffffff', '#111111', '#e5e2da', '#4a5fd1'];
const ACCENT = 'oklch(58% 0.14 260)';

const STRINGS = {
  fr: {
    appName: 'Collage Photo',
    formatLabel: 'Format final',
    fileLabel: 'Fichier',
    export: 'Exporter',
    exporting: 'Export…',
    templatesHeader: 'Modèles',
    spacingHeader: 'Espacement',
    bgColorHeader: 'Couleur du fond',
    addPhotosPrompt: 'Ajoutez des photos pour commencer.',
    cellSettingsHeader: 'Réglage de la case',
    zoomLabel: 'Zoom',
    rotationLabel: 'Rotation',
    dragHint: 'Glissez la photo pour la repositionner, molette pour zoomer.',
    replace: 'Remplacer',
    reset: 'Réinitialiser',
    removePhoto: 'Retirer la photo',
    noSelectionHint: 'Cliquez sur une case avec une photo pour ajuster le zoom et la rotation.',
    templates: {
      single: 'Simple',
      'split-h': '2 côte à côte',
      'split-v': '2 empilées',
      'trio-col': '3 colonnes',
      'trio-row': '3 lignes',
      'big-left': 'Grande à gauche',
      'big-top': 'Grande en haut',
      grid4: 'Grille 2x2',
      'hero-strip': 'Une grande + 3',
      'quad-row': '4 colonnes',
      'five-grid': '5 photos',
      grid6: 'Grille 3x2',
    },
    formats: {
      square: 'Carré (1:1)',
      portrait: 'Portrait (3:4)',
      landscape: 'Paysage (4:3)',
      story: 'Story (9:16)',
      a4p: 'A4 Portrait (impression)',
      a4l: 'A4 Paysage (impression)',
      a5p: 'A5 Portrait (impression)',
      a5l: 'A5 Paysage (impression)',
    },
  },
  ja: {
    appName: 'コラージュ写真',
    formatLabel: '仕上がりの形式',
    fileLabel: 'ファイル形式',
    export: 'エクスポート',
    exporting: 'エクスポート中…',
    templatesHeader: 'テンプレート',
    spacingHeader: '余白',
    bgColorHeader: '背景色',
    addPhotosPrompt: '写真を追加して始めましょう。',
    cellSettingsHeader: 'コマの設定',
    zoomLabel: 'ズーム',
    rotationLabel: '回転',
    dragHint: '写真をドラッグして位置を調整、ホイールでズームできます。',
    replace: '置き換え',
    reset: 'リセット',
    removePhoto: '写真を削除',
    noSelectionHint: '写真が入ったコマをクリックすると、ズームと回転を調整できます。',
    templates: {
      single: 'シンプル',
      'split-h': '横に2枚',
      'split-v': '縦に2枚',
      'trio-col': '3列',
      'trio-row': '3段',
      'big-left': '左に大きく',
      'big-top': '上に大きく',
      grid4: '2×2グリッド',
      'hero-strip': '大きい1枚+3枚',
      'quad-row': '4列',
      'five-grid': '5枚',
      grid6: '3×2グリッド',
    },
    formats: {
      square: '正方形 (1:1)',
      portrait: '縦長 (3:4)',
      landscape: '横長 (4:3)',
      story: 'ストーリー (9:16)',
      a4p: 'A4 縦 (印刷用)',
      a4l: 'A4 横 (印刷用)',
      a5p: 'A5 縦 (印刷用)',
      a5l: 'A5 横 (印刷用)',
    },
  },
};

function computeExportSize(format) {
  if (format.print) return format.print;
  if (format.ratio >= 1) return { w: 2000, h: Math.round(2000 / format.ratio) };
  return { h: 2000, w: Math.round(2000 * format.ratio) };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('collage-lang') || 'fr'; } catch (e) { return 'fr'; }
  });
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

  const fileInputRef = useRef(null);
  const cellRefs = useRef({});
  const photoSeqRef = useRef(0);
  const pendingCellIndexRef = useRef(null);

  const t = STRINGS[lang];
  const tmpl = useMemo(() => TEMPLATES.find(x => x.id === templateId) || TEMPLATES[0], [templateId]);
  const format = useMemo(() => FORMATS.find(f => f.id === formatId) || FORMATS[0], [formatId]);
  const gapPct = gapUnits / 1000;

  useEffect(() => {
    document.documentElement.lang = lang === 'ja' ? 'ja' : 'fr';
    document.title = t.appName;
    try { localStorage.setItem('collage-lang', lang); } catch (e) { /* ignore */ }
  }, [lang]);

  const addPhotosClick = () => {
    pendingCellIndexRef.current = null;
    fileInputRef.current && fileInputRef.current.click();
  };

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newPhotos = files.map(f => ({ id: 'p' + (++photoSeqRef.current), url: URL.createObjectURL(f) }));
    const pending = pendingCellIndexRef.current;

    setPhotos(prev => [...prev, ...newPhotos]);
    setAssignments(prev => {
      const next = { ...prev };
      if (pending != null) {
        next[pending] = { photoId: newPhotos[0].id, panX: 0, panY: 0, zoom: 1, rot: 0 };
      } else {
        let ni = 0;
        for (let i = 0; i < tmpl.slots.length && ni < newPhotos.length; i++) {
          if (!next[i]) { next[i] = { photoId: newPhotos[ni].id, panX: 0, panY: 0, zoom: 1, rot: 0 }; ni++; }
        }
      }
      return next;
    });
    if (pending != null) setSelectedCell(pending);

    pendingCellIndexRef.current = null;
    e.target.value = '';
  };

  const selectTemplate = (id) => {
    const newTmpl = TEMPLATES.find(x => x.id === id) || TEMPLATES[0];
    setTemplateId(id);
    setAssignments(prev => {
      const assignedIds = new Set(Object.values(prev).map(a => a.photoId));
      const unassigned = photos.filter(p => !assignedIds.has(p.id));
      const next = { ...prev };
      let ni = 0;
      for (let i = 0; i < newTmpl.slots.length && ni < unassigned.length; i++) {
        if (!next[i]) { next[i] = { photoId: unassigned[ni].id, panX: 0, panY: 0, zoom: 1, rot: 0 }; ni++; }
      }
      return next;
    });
  };

  const assignPhoto = (index, photoId) => {
    setAssignments(prev => ({ ...prev, [index]: { photoId, panX: 0, panY: 0, zoom: 1, rot: 0 } }));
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

  const onCellDrop = (i, e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      const file = e.dataTransfer.files[0];
      const photo = { id: 'p' + (++photoSeqRef.current), url: URL.createObjectURL(file) };
      setPhotos(prev => [...prev, photo]);
      assignPhoto(i, photo.id);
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
      [index]: { ...prev[index], zoom: clamp(prev[index].zoom + delta, 1, 4) },
    }));
  };

  const removePhoto = (id) => {
    setPhotos(prev => prev.filter(x => x.id !== id));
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
        const outerX = rect.x * size.w, outerY = rect.y * size.h, outerW = rect.w * size.w, outerH = rect.h * size.h;
        const padX = outerW * gp, padY = outerH * gp;
        const cellX = outerX + padX, cellY = outerY + padY, cellW = outerW - 2 * padX, cellH = outerH - 2 * padY;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cellX, cellY, cellW, cellH);
        ctx.clip();
        ctx.translate(cellX + cellW / 2, cellY + cellH / 2);
        ctx.translate(a.panX * cellW, a.panY * cellH);
        ctx.rotate(a.rot * Math.PI / 180);
        ctx.scale(a.zoom, a.zoom);
        const scale = Math.min(cellW / img.width, cellH / img.height);
        const drawW = img.width * scale, drawH = img.height * scale;
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100%', background: 'oklch(97% 0.005 90)', fontFamily: "-apple-system,'Helvetica Neue',Helvetica,Arial,sans-serif", color: 'oklch(22% 0.01 90)', overflow: 'hidden' }}>

      <input type="file" accept="image/*" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleFilesSelected} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 20px', background: '#fff', borderBottom: '1px solid oklch(90% 0.005 90)', flexShrink: 0 }}>
        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em' }}>{t.appName}</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', border: '1px solid oklch(88% 0.005 90)', borderRadius: 6, overflow: 'hidden' }}>
          <button
            onClick={() => setLang('fr')}
            style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'fr' ? 700 : 400, border: 'none', background: lang === 'fr' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'fr' ? ACCENT : 'inherit', cursor: 'pointer' }}
          >FR</button>
          <button
            onClick={() => setLang('ja')}
            style={{ padding: '6px 10px', fontSize: 12, fontWeight: lang === 'ja' ? 700 : 400, border: 'none', borderLeft: '1px solid oklch(88% 0.005 90)', background: lang === 'ja' ? 'oklch(94% 0.03 260)' : '#fff', color: lang === 'ja' ? ACCENT : 'inherit', cursor: 'pointer' }}
          >日本語</button>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
          {t.formatLabel}
          <select value={formatId} onChange={e => setFormatId(e.target.value)} style={{ fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid oklch(88% 0.005 90)', background: '#fff', color: 'inherit' }}>
            {FORMATS.map(f => <option key={f.id} value={f.id}>{t.formats[f.id]}</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'oklch(50% 0.01 90)' }}>
          {t.fileLabel}
          <select value={exportFormat} onChange={e => setExportFormat(e.target.value)} style={{ fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid oklch(88% 0.005 90)', background: '#fff', color: 'inherit' }}>
            <option value="png">PNG</option>
            <option value="jpg">JPG</option>
          </select>
        </label>
        <button className="export-btn" onClick={exportImage} disabled={exporting} style={{ padding: '10px 18px', borderRadius: 8, border: 'none', background: 'oklch(58% 0.14 260)', color: '#fff', fontSize: 14, fontWeight: 600, cursor: exporting ? 'default' : 'pointer' }}>
          {exporting ? t.exporting : t.export}
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>

        <div style={{ width: 230, flexShrink: 0, background: '#fff', borderRight: '1px solid oklch(90% 0.005 90)', padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', marginBottom: 10 }}>{t.templatesHeader}</div>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderBottom: '1px solid oklch(90% 0.005 90)', background: 'oklch(98.5% 0.003 90)', overflowX: 'auto', flexShrink: 0 }}>
            <button onClick={addPhotosClick} style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 8, border: '1.5px dashed oklch(75% 0.01 90)', background: '#fff', color: 'oklch(50% 0.01 90)', fontSize: 22, cursor: 'pointer' }}>+</button>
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
                        <div style={{ position: 'absolute', inset: 0, transform: `translate(${a.panX * 100}%, ${a.panY * 100}%) rotate(${a.rot}deg) scale(${a.zoom})`, transformOrigin: 'center' }}>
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
                <input type="range" min="1" max="4" step="0.01" value={selCell.zoom} onChange={onZoomChange} />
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

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
