window.Collage = window.Collage || {};

(function (C) {
  const { useRef, useState, useEffect } = React;
  const ACCENT = C.ACCENT;
  const clamp = C.clamp;
  const photoTransformStyle = C.photoTransformStyle;

  const RESIZE_HANDLES = [
    { id: 'nw', left: 0, top: 0, cursor: 'nwse-resize' },
    { id: 'n', left: 0.5, top: 0, cursor: 'ns-resize' },
    { id: 'ne', left: 1, top: 0, cursor: 'nesw-resize' },
    { id: 'e', left: 1, top: 0.5, cursor: 'ew-resize' },
    { id: 'se', left: 1, top: 1, cursor: 'nwse-resize' },
    { id: 's', left: 0.5, top: 1, cursor: 'ns-resize' },
    { id: 'sw', left: 0, top: 1, cursor: 'nesw-resize' },
    { id: 'w', left: 0, top: 0.5, cursor: 'ew-resize' },
  ];

  var FRAME_SNAP_PX = 8;
  var FRAME_EDGE_ZONE_PX = 14;

  /** True when the pointer is within `threshold` px of any edge of `el` — the border strip where dragging should move the whole frame instead of panning the photo inside it. */
  function isNearFrameEdge(e, el, threshold) {
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    return x <= threshold || y <= threshold || (rect.width - x) <= threshold || (rect.height - y) <= threshold;
  }

  function snapValue(v, targets, eps) {
    if (!targets) return v;
    for (var i = 0; i < targets.length; i++) {
      if (Math.abs(v - targets[i]) <= eps) return targets[i];
    }
    return v;
  }

  function applyResize(start, dx, dy, handleId, snap) {
    var x = start.x;
    var y = start.y;
    var w = start.w;
    var h = start.h;
    if (handleId.indexOf('w') >= 0) {
      var left = x + dx;
      if (snap) left = snapValue(left, snap.xTargets, snap.x);
      w = (x + w) - left;
      x = left;
    }
    if (handleId.indexOf('e') >= 0) {
      var right = x + w + dx;
      if (snap) right = snapValue(right, snap.xTargets, snap.x);
      w = right - x;
    }
    if (handleId.indexOf('n') >= 0) {
      var top = y + dy;
      if (snap) top = snapValue(top, snap.yTargets, snap.y);
      h = (y + h) - top;
      y = top;
    }
    if (handleId.indexOf('s') >= 0) {
      var bottom = y + h + dy;
      if (snap) bottom = snapValue(bottom, snap.yTargets, snap.y);
      h = bottom - y;
    }
    return C.clampImageFrame({ x: x, y: y, w: w, h: h });
  }

  /** Corner-handle resize for stickers: keeps the icon's own aspect ratio (so vector art never squishes) by deriving h from the dragged w and a fixed w/h ratio `k` computed once at drag-start. Edge handles bypass this and reuse applyResize() for a free single-axis stretch, matching text/image behavior. */
  function applyStickerCornerResize(start, dx, dy, handleId, k) {
    var free = applyResize(start, dx, dy, handleId, null);
    var anchorX = handleId.indexOf('w') >= 0 ? start.x + start.w : start.x;
    var anchorY = handleId.indexOf('n') >= 0 ? start.y + start.h : start.y;
    var newW = free.w;
    var newH = newW * k;
    var newX = handleId.indexOf('w') >= 0 ? anchorX - newW : anchorX;
    var newY = handleId.indexOf('n') >= 0 ? anchorY - newH : anchorY;
    return C.clampImageFrame({ x: newX, y: newY, w: newW, h: newH });
  }

  function PageCanvas({
    project,
    page,
    photos,
    bgImages,
    selectedImageIndex,
    selectedTextId,
    selectedStickerId,
    onSelectImage,
    onSelectText,
    onSelectSticker,
    onUpdateImage,
    onUpdateFrame,
    onUpdateText,
    onUpdateSticker,
    onAssignPhoto,
    onAddPhotoFile,
    selectedStripPhoto,
    onClearStripPhoto,
  }) {
    const cellRefs = useRef({});
    const pageRef = useRef(null);
    const containerRef = useRef(null);
    const suppressClickRef = useRef(false);
    const [pageBox, setPageBox] = useState({ w: 420, h: 594 });
    const [edgeHoverIndex, setEdgeHoverIndex] = useState(null);
    const style = C.getZineStyle(project.styleId);
    const resolved = C.resolvePageLayout(page, style, project);
    const isFullBleed = C.pageIsFullBleedSingle(page);
    const bgImage = page.backgroundImageId ? (bgImages || []).find(b => b.id === page.backgroundImageId) : null;
    const defaultSlots = C.defaultImageSlots(page, project);
    const size = C.getPagePixelSize(project.format, { bleedMm: 0, dpi: 72 });
    const ratio = size.ratio;

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const fit = () => {
        const cs = window.getComputedStyle(el);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        const cw = el.clientWidth - padX;
        const ch = el.clientHeight - padY;
        if (cw < 2 || ch < 2) return;
        var w;
        var h;
        if (cw / ch > ratio) {
          h = ch;
          w = h * ratio;
        } else {
          w = cw;
          h = w / ratio;
        }
        setPageBox({ w: Math.floor(w), h: Math.floor(h) });
      };
      fit();
      if (typeof ResizeObserver === 'undefined') {
        window.addEventListener('resize', fit);
        return function () { window.removeEventListener('resize', fit); };
      }
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      return function () { ro.disconnect(); };
    }, [ratio, project.format && project.format.id, project.format && project.format.widthMm, project.format && project.format.heightMm]);

    const textScale = pageBox.w / 600;

    const pageNormDelta = (ev, startX, startY) => {
      const rect = pageRef.current && pageRef.current.getBoundingClientRect();
      if (!rect || rect.width < 1 || rect.height < 1) return { dx: 0, dy: 0 };
      return {
        dx: (ev.clientX - startX) / rect.width,
        dy: (ev.clientY - startY) / rect.height,
      };
    };

    const startFrameMove = (index, e) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectImage(index);
      onSelectText(null);
      onSelectSticker(null);
      const slot = resolved.imageSlots[index];
      if (!slot || !onUpdateFrame) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: slot.x, y: slot.y, w: slot.w, h: slot.h };
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        onUpdateFrame(index, C.clampImageFrame({
          x: start.x + d.dx,
          y: start.y + d.dy,
          w: start.w,
          h: start.h,
        }));
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startFrameResize = (index, handleId, e) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectImage(index);
      onSelectText(null);
      onSelectSticker(null);
      const slot = resolved.imageSlots[index];
      if (!slot || !onUpdateFrame) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: slot.x, y: slot.y, w: slot.w, h: slot.h };
      const defaultSlot = defaultSlots[index];
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        const rect = pageRef.current && pageRef.current.getBoundingClientRect();
        var snap = null;
        if (rect && rect.width > 1 && rect.height > 1) {
          snap = {
            x: FRAME_SNAP_PX / rect.width,
            y: FRAME_SNAP_PX / rect.height,
            xTargets: defaultSlot ? [0, 1, defaultSlot.x, defaultSlot.x + defaultSlot.w] : [0, 1],
            yTargets: defaultSlot ? [0, 1, defaultSlot.y, defaultSlot.y + defaultSlot.h] : [0, 1],
          };
        }
        onUpdateFrame(index, applyResize(start, d.dx, d.dy, handleId, snap));
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startDrag = (index, e) => {
      const a = page.images && page.images[index];
      const cellEl = cellRefs.current[index];
      const moveFrame = e.altKey || e.metaKey || !(a && a.photoId) || isNearFrameEdge(e, cellEl, FRAME_EDGE_ZONE_PX);
      if (moveFrame) {
        startFrameMove(index, e);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      onSelectImage(index);
      if (!cellEl) return;
      const rect = cellEl.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const startPan = { x: a.panX, y: a.panY };
      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / rect.width;
        const dy = (ev.clientY - startY) / rect.height;
        onUpdateImage(index, {
          panX: clamp(startPan.x + dx, -0.6, 0.6),
          panY: clamp(startPan.y + dy, -0.6, 0.6),
        });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startTextMove = (id, e) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectText(id);
      onSelectImage(null);
      onSelectSticker(null);
      const tx = (page.texts || []).find(t => t.id === id);
      if (!tx || !onUpdateText) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: tx.x, y: tx.y, w: tx.w, h: tx.h };
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        onUpdateText(id, C.clampImageFrame({
          x: start.x + d.dx,
          y: start.y + d.dy,
          w: start.w,
          h: start.h,
        }));
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startTextResize = (id, handleId, e) => {
      e.preventDefault();
      e.stopPropagation();
      const tx = (page.texts || []).find(t => t.id === id);
      if (!tx || !onUpdateText) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: tx.x, y: tx.y, w: tx.w, h: tx.h };
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        const rect = pageRef.current && pageRef.current.getBoundingClientRect();
        var snap = null;
        if (rect && rect.width > 1 && rect.height > 1) {
          snap = {
            x: FRAME_SNAP_PX / rect.width,
            y: FRAME_SNAP_PX / rect.height,
            xTargets: [0, 1],
            yTargets: [0, 1],
          };
        }
        onUpdateText(id, applyResize(start, d.dx, d.dy, handleId, snap));
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startStickerMove = (id, e) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectSticker(id);
      onSelectImage(null);
      onSelectText(null);
      const st = (page.stickers || []).find(s => s.id === id);
      if (!st || !onUpdateSticker) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: st.x, y: st.y, w: st.w, h: st.h };
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        onUpdateSticker(id, C.clampImageFrame({
          x: start.x + d.dx,
          y: start.y + d.dy,
          w: start.w,
          h: start.h,
        }));
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startStickerResize = (id, handleId, e) => {
      e.preventDefault();
      e.stopPropagation();
      const st = (page.stickers || []).find(s => s.id === id);
      if (!st || !onUpdateSticker) return;
      const asset = C.getStickerAsset(st.assetId);
      const iconAspect = (asset && asset.aspect) || 1;
      const pageAspect = (project.format && project.format.widthMm && project.format.heightMm)
        ? (project.format.widthMm / project.format.heightMm) : 1;
      const k = pageAspect / iconAspect;
      const isCorner = handleId.length === 2;
      const startX = e.clientX;
      const startY = e.clientY;
      const start = { x: st.x, y: st.y, w: st.w, h: st.h };
      let moved = false;
      const onMove = (ev) => {
        const d = pageNormDelta(ev, startX, startY);
        if (Math.abs(d.dx) > 0.002 || Math.abs(d.dy) > 0.002) moved = true;
        const next = isCorner
          ? applyStickerCornerResize(start, d.dx, d.dy, handleId, k)
          : applyResize(start, d.dx, d.dy, handleId, null);
        onUpdateSticker(id, next);
      };
      const onUp = () => {
        if (moved) suppressClickRef.current = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const onWheelZoom = (index, e) => {
      const a = page.images && page.images[index];
      if (!a) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.06 : 0.06;
      onUpdateImage(index, { zoom: clamp((a.zoom || 1) + delta, 0.25, 4) });
    };

    const onCellClick = (i, e) => {
      e.stopPropagation();
      onSelectText(null);
      onSelectSticker(null);
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        onSelectImage(i);
        return;
      }
      const a = page.images && page.images[i];
      if (a && a.photoId) {
        onSelectImage(i);
        return;
      }
      if (selectedStripPhoto) {
        onAssignPhoto(i, selectedStripPhoto);
        onClearStripPhoto && onClearStripPhoto();
        return;
      }
      if (selectedImageIndex === i) {
        onAddPhotoFile && onAddPhotoFile(i);
        return;
      }
      onSelectImage(i);
    };

    const onCellDrop = (i, e) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        onAddPhotoFile && onAddPhotoFile(i, e.dataTransfer.files[0]);
        return;
      }
      const id = e.dataTransfer.getData('text/plain');
      if (id && id.indexOf('p') === 0) onAssignPhoto(i, id);
    };

    return (
      <div
        ref={containerRef}
        style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28, overflow: 'hidden' }}
        onClick={() => { onSelectImage(null); onSelectText(null); onSelectSticker(null); }}
      >
        <div
          ref={pageRef}
          className="zine-page-canvas"
          style={{
            position: 'relative',
            width: pageBox.w,
            height: pageBox.h,
            flexShrink: 0,
            background: bgImage ? undefined : (page.background || style.paperColor),
            backgroundImage: bgImage ? 'url(' + bgImage.url + ')' : undefined,
            backgroundSize: bgImage ? 'cover' : undefined,
            backgroundPosition: bgImage ? 'center' : undefined,
            backgroundRepeat: bgImage ? 'no-repeat' : undefined,
            boxShadow: '0 2px 24px rgba(0,0,0,0.12)',
            borderRadius: 4,
            overflow: 'hidden',
          }}
        >
          {resolved.imageSlots.map((slot, i) => {
            const a = page.images && page.images[i];
            const photo = a && a.photoId ? photos.find(p => p.id === a.photoId) : null;
            const selected = selectedImageIndex === i;
            const tilt = slot.tilt || 0;
            const isPolaroid = slot.frame === 'polaroid';
            const isBordered = slot.frame === 'border';
            const pxPerMm = pageBox.w / (project.format.widthMm || 148);
            const borderWidthPx = (slot.borderWidthMm || 1.2) * pxPerMm;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: (slot.x * 100) + '%',
                  top: (slot.y * 100) + '%',
                  width: (slot.w * 100) + '%',
                  height: (slot.h * 100) + '%',
                  transform: tilt ? 'rotate(' + tilt + 'deg)' : undefined,
                  zIndex: selected ? 5 : 1,
                }}
              >
                {isPolaroid && (
                  <div style={{
                    position: 'absolute',
                    left: '-6%', top: '-6%', right: '-6%', bottom: '-18%',
                    background: style.frameColor || '#fff',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                    borderRadius: 2,
                  }} />
                )}
                <div
                  ref={el => { cellRefs.current[i] = el; }}
                  onPointerDown={e => startDrag(i, e)}
                  onWheel={e => onWheelZoom(i, e)}
                  onClick={e => onCellClick(i, e)}
                  onDrop={e => onCellDrop(i, e)}
                  onDragOver={e => e.preventDefault()}
                  onMouseMove={e => {
                    const nearEdge = isNearFrameEdge(e, cellRefs.current[i], FRAME_EDGE_ZONE_PX);
                    setEdgeHoverIndex(prev => (nearEdge ? i : (prev === i ? null : prev)));
                  }}
                  onMouseLeave={() => setEdgeHoverIndex(prev => (prev === i ? null : prev))}
                  style={{
                    position: 'absolute',
                    inset: isPolaroid ? 0 : ((resolved.gapPct * 100) + '%'),
                    overflow: 'hidden',
                    background: photo ? (bgImage ? 'transparent' : (page.background || style.paperColor || '#fff')) : '#e6e3db',
                    cursor: (photo && edgeHoverIndex !== i) ? 'grab' : 'move',
                    outline: selected ? '2.5px solid ' + ACCENT : '2.5px solid transparent',
                    outlineOffset: '-2.5px',
                    border: (isBordered && !photo) ? borderWidthPx + 'px solid ' + (slot.borderColor || '#000') : undefined,
                    boxSizing: 'border-box',
                    borderRadius: resolved.gapPct > 0 ? 3 : 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    touchAction: 'none',
                  }}
                >
                  {photo && isBordered && (
                    <img
                      src={photo.url}
                      draggable="false"
                      alt=""
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        width: 'auto',
                        height: 'auto',
                        display: 'block',
                        objectFit: 'contain',
                        border: borderWidthPx + 'px solid ' + (slot.borderColor || '#000'),
                        boxSizing: 'border-box',
                        transform: photoTransformStyle(a),
                        transformOrigin: 'center',
                        userSelect: 'none',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {photo && !isBordered && (
                    <div style={Object.assign({}, C.spreadWrapperStyle(a && a.spread), { transform: photoTransformStyle(a), transformOrigin: 'center' })}>
                      <img src={photo.url} draggable="false" alt="" style={{ width: '100%', height: '100%', objectFit: isFullBleed ? 'cover' : 'contain', userSelect: 'none', pointerEvents: 'none' }} />
                    </div>
                  )}
                  {!photo && <div style={{ fontSize: 26, color: 'oklch(65% 0.01 90)', pointerEvents: 'none' }}>+</div>}
                </div>
                {selected && onUpdateFrame && RESIZE_HANDLES.map(h => (
                  <div
                    key={h.id}
                    onPointerDown={e => startFrameResize(i, h.id, e)}
                    onClick={e => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: (h.left * 100) + '%',
                      top: (h.top * 100) + '%',
                      width: 10,
                      height: 10,
                      marginLeft: -5,
                      marginTop: -5,
                      background: '#fff',
                      border: '2px solid ' + ACCENT,
                      borderRadius: 2,
                      cursor: h.cursor,
                      zIndex: 6,
                      boxSizing: 'border-box',
                      touchAction: 'none',
                    }}
                  />
                ))}
              </div>
            );
          })}

          {(page.texts || []).map(textEl => {
            const selected = selectedTextId === textEl.id;
            const fontSize = Math.max(8, (textEl.fontSizePx || 14) * textScale);
            return (
              <div
                key={textEl.id}
                style={{
                  position: 'absolute',
                  left: (textEl.x * 100) + '%',
                  top: (textEl.y * 100) + '%',
                  width: (textEl.w * 100) + '%',
                  height: (textEl.h * 100) + '%',
                  transform: textEl.rot ? 'rotate(' + textEl.rot + 'deg)' : undefined,
                  transformOrigin: 'center',
                  zIndex: selected ? 5 : 4,
                }}
              >
                <div
                  onPointerDown={e => startTextMove(textEl.id, e)}
                  onClick={e => {
                    e.stopPropagation();
                    if (suppressClickRef.current) { suppressClickRef.current = false; return; }
                    onSelectText(textEl.id);
                    onSelectImage(null);
                  }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: textEl.align === 'left' ? 'flex-start' : (textEl.align === 'right' ? 'flex-end' : 'center'),
                    fontFamily: textEl.fontFamily || style.fontFamily,
                    fontSize: fontSize,
                    fontWeight: textEl.weight,
                    color: textEl.color,
                    textAlign: textEl.align,
                    padding: 4,
                    outline: selected ? '2px solid ' + ACCENT : '2px solid transparent',
                    cursor: 'move',
                    overflow: 'hidden',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    lineHeight: 1.25,
                    boxSizing: 'border-box',
                    touchAction: 'none',
                  }}
                >
                  {textEl.content || '…'}
                </div>
                {selected && onUpdateText && RESIZE_HANDLES.map(h => (
                  <div
                    key={h.id}
                    onPointerDown={e => startTextResize(textEl.id, h.id, e)}
                    onClick={e => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: (h.left * 100) + '%',
                      top: (h.top * 100) + '%',
                      width: 10,
                      height: 10,
                      marginLeft: -5,
                      marginTop: -5,
                      background: '#fff',
                      border: '2px solid ' + ACCENT,
                      borderRadius: 2,
                      cursor: h.cursor,
                      zIndex: 6,
                      boxSizing: 'border-box',
                      touchAction: 'none',
                    }}
                  />
                ))}
              </div>
            );
          })}

          {(page.stickers || []).map(stickerEl => {
            const asset = C.getStickerAsset(stickerEl.assetId);
            if (!asset) return null;
            const selected = selectedStickerId === stickerEl.id;
            return (
              <div
                key={stickerEl.id}
                style={{
                  position: 'absolute',
                  left: (stickerEl.x * 100) + '%',
                  top: (stickerEl.y * 100) + '%',
                  width: (stickerEl.w * 100) + '%',
                  height: (stickerEl.h * 100) + '%',
                  transform: 'rotate(' + (stickerEl.rot || 0) + 'deg) scaleX(' + (stickerEl.flipX ? -1 : 1) + ')',
                  transformOrigin: 'center',
                  zIndex: selected ? 7 : 6,
                }}
              >
                <div
                  onPointerDown={e => startStickerMove(stickerEl.id, e)}
                  onClick={e => {
                    e.stopPropagation();
                    if (suppressClickRef.current) { suppressClickRef.current = false; return; }
                    onSelectSticker(stickerEl.id);
                    onSelectImage(null);
                    onSelectText(null);
                  }}
                  dangerouslySetInnerHTML={{ __html: C.stickerMarkup(asset, stickerEl.color) }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    outline: selected ? '2px solid ' + ACCENT : '2px solid transparent',
                    cursor: 'move',
                    touchAction: 'none',
                  }}
                />
                {selected && onUpdateSticker && RESIZE_HANDLES.map(h => (
                  <div
                    key={h.id}
                    onPointerDown={e => startStickerResize(stickerEl.id, h.id, e)}
                    onClick={e => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: (h.left * 100) + '%',
                      top: (h.top * 100) + '%',
                      width: 10,
                      height: 10,
                      marginLeft: -5,
                      marginTop: -5,
                      background: '#fff',
                      border: '2px solid ' + ACCENT,
                      borderRadius: 2,
                      cursor: h.cursor,
                      zIndex: 8,
                      boxSizing: 'border-box',
                      touchAction: 'none',
                    }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  C.PageCanvas = PageCanvas;
})(window.Collage);
