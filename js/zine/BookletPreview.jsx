window.Collage = window.Collage || {};

(function (C) {
  function MiniPage({ page, photos, bgImages, project, label, fill }) {
    const style = C.getZineStyle(project.styleId);
    const resolved = C.resolvePageLayout(page, style, project);
    const ratio = C.getPagePixelSize(project.format, { bleedMm: 0 }).ratio;
    const isFullBleed = C.pageIsFullBleedSingle(page);
    const bgImage = page.backgroundImageId ? (bgImages || []).find(b => b.id === page.backgroundImageId) : null;

    return (
      <div style={fill ? { width: '100%', height: '100%', display: 'flex', flexDirection: 'column' } : { flex: 1, maxWidth: 220 }}>
        {label != null && label !== '' && (
          <div style={{ fontSize: 11, color: 'oklch(50% 0.01 90)', marginBottom: 6, textAlign: 'center', flexShrink: 0 }}>{label}</div>
        )}
        <div style={{
          position: 'relative',
          width: '100%',
          flex: fill ? 1 : undefined,
          minHeight: fill ? 0 : undefined,
          aspectRatio: fill ? undefined : String(ratio),
          height: fill ? '100%' : undefined,
          background: bgImage ? undefined : (page.background || style.paperColor),
          backgroundImage: bgImage ? 'url(' + bgImage.url + ')' : undefined,
          backgroundSize: bgImage ? 'cover' : undefined,
          backgroundPosition: bgImage ? 'center' : undefined,
          backgroundRepeat: bgImage ? 'no-repeat' : undefined,
          boxShadow: fill ? 'none' : '0 1px 10px rgba(0,0,0,0.1)',
          overflow: 'hidden',
          borderRadius: fill ? 0 : 2,
        }}>
          {resolved.imageSlots.map((slot, i) => {
            const a = page.images && page.images[i];
            const photo = a && a.photoId ? photos.find(p => p.id === a.photoId) : null;
            if (!photo) return null;
            const isPolaroid = slot.frame === 'polaroid';
            return (
              <div key={i} style={{
                position: 'absolute',
                left: (slot.x * 100) + '%',
                top: (slot.y * 100) + '%',
                width: (slot.w * 100) + '%',
                height: (slot.h * 100) + '%',
                overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute',
                  inset: isPolaroid ? 0 : ((resolved.gapPct * 100) + '%'),
                  overflow: 'hidden',
                }}>
                  <div style={Object.assign({}, C.spreadWrapperStyle(a && a.spread), { transform: C.photoTransformStyle(a), transformOrigin: 'center' })}>
                    <img src={photo.url} alt="" style={{ width: '100%', height: '100%', objectFit: isFullBleed ? 'cover' : 'contain' }} />
                  </div>
                </div>
              </div>
            );
          })}
          {(page.texts || []).map(tx => (
            <div key={tx.id} style={{
              position: 'absolute',
              left: (tx.x * 100) + '%',
              top: (tx.y * 100) + '%',
              width: (tx.w * 100) + '%',
              height: (tx.h * 100) + '%',
              transform: tx.rot ? 'rotate(' + tx.rot + 'deg)' : undefined,
              transformOrigin: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: tx.align === 'left' ? 'flex-start' : (tx.align === 'right' ? 'flex-end' : 'center'),
              fontFamily: tx.fontFamily,
              fontSize: fill ? 7 : 8,
              textAlign: tx.align,
              color: tx.color,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
            }}>{tx.content}</div>
          ))}
          {(page.stickers || []).map(st => {
            const asset = C.getStickerAsset(st.assetId);
            if (!asset) return null;
            return (
              <div key={st.id} style={{
                position: 'absolute',
                left: (st.x * 100) + '%',
                top: (st.y * 100) + '%',
                width: (st.w * 100) + '%',
                height: (st.h * 100) + '%',
                transform: 'rotate(' + (st.rot || 0) + 'deg) scaleX(' + (st.flipX ? -1 : 1) + ')',
                transformOrigin: 'center',
              }} dangerouslySetInnerHTML={{ __html: C.stickerMarkup(asset, st.color) }} />
            );
          })}
        </div>
      </div>
    );
  }

  function BookletPreview({ project, photos, bgImages, lang }) {
    const z = C.STRINGS[lang].zine;
    const pages = project.pages || [];
    const spreads = [];

    if (pages.length) {
      spreads.push({ left: null, right: pages[0], rightIndex: 0, kind: 'cover' });
    }
    for (let i = 1; i < pages.length; i += 2) {
      spreads.push({
        left: pages[i],
        leftIndex: i,
        right: pages[i + 1] || null,
        rightIndex: pages[i + 1] ? i + 1 : null,
        kind: 'spread',
      });
    }

    return (
      <div className="zine-booklet-preview" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 28, alignItems: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', alignSelf: 'stretch' }}>{z.bookletPreview}</div>
        {spreads.map((sp, idx) => (
          <div key={idx} style={{ display: 'flex', gap: 4, width: '100%', maxWidth: 480, justifyContent: 'center', alignItems: 'flex-start' }}>
            {sp.kind === 'cover' ? (
              <div style={{ flex: 1 }} />
            ) : (
              sp.left ? (
                <MiniPage page={sp.left} photos={photos} bgImages={bgImages} project={project} label={(sp.leftIndex + 1)} />
              ) : (
                <div style={{ flex: 1 }} />
              )
            )}
            {sp.right ? (
              <MiniPage page={sp.right} photos={photos} bgImages={bgImages} project={project} label={sp.kind === 'cover' ? z.cover : (sp.rightIndex + 1)} />
            ) : (
              <div style={{ flex: 1 }} />
            )}
          </div>
        ))}
      </div>
    );
  }

  /** Preview of the printable A4 landscape fold sheet (2×4 panels, top row upside-down). */
  function OnesheetPreview({ project, photos, bgImages, lang }) {
    const z = C.STRINGS[lang].zine;
    const style = C.getZineStyle(project.styleId);
    const eight = C.padOrTrimToEightPages(project.pages, style.paperColor);
    const sheet = C.ONE_SHEET_A4;
    const panelFormat = {
      id: 'custom',
      widthMm: sheet.widthMm / 4,
      heightMm: sheet.heightMm / 2,
    };
    const panelProject = Object.assign({}, project, { format: panelFormat });

    return (
      <div className="zine-onesheet-preview" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', alignSelf: 'stretch' }}>{z.onesheetPreview}</div>
        <div style={{
          position: 'relative',
          width: '100%',
          maxWidth: 640,
          aspectRatio: String(sheet.widthMm / sheet.heightMm),
          background: 'oklch(96% 0.005 90)',
          boxShadow: '0 2px 16px rgba(0,0,0,0.12)',
          border: '1px solid oklch(88% 0.005 90)',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridTemplateRows: 'repeat(2, 1fr)',
        }}>
          {C.ONE_SHEET_PAGE_ORDER.map(function (cell) {
            const page = eight[cell.page - 1];
            return (
              <div
                key={cell.page + '-' + cell.col + '-' + cell.row}
                style={{
                  gridColumn: cell.col + 1,
                  gridRow: cell.row + 1,
                  position: 'relative',
                  borderRight: cell.col < 3 ? '1px dashed oklch(78% 0.01 90)' : 'none',
                  borderBottom: cell.row === 0 ? '1px dashed oklch(78% 0.01 90)' : 'none',
                  overflow: 'hidden',
                  background: '#fff',
                }}
              >
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  transform: cell.rotate180 ? 'rotate(180deg)' : undefined,
                }}>
                  <MiniPage page={page} photos={photos} bgImages={bgImages} project={panelProject} fill />
                </div>
                <div style={{
                  position: 'absolute',
                  left: 4,
                  top: 3,
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'oklch(45% 0.02 260)',
                  background: 'rgba(255,255,255,0.85)',
                  padding: '1px 5px',
                  borderRadius: 3,
                  zIndex: 2,
                  pointerEvents: 'none',
                }}>
                  {cell.page}{cell.rotate180 ? ' ↑' : ''}
                </div>
              </div>
            );
          })}
          {/* Cut slit guide across middle of panels 2–3 (cols 1–2), center horizontal */}
          <div style={{
            position: 'absolute',
            left: '25%',
            right: '25%',
            top: '50%',
            height: 0,
            borderTop: '2px dashed rgb(190, 70, 70)',
            transform: 'translateY(-1px)',
            zIndex: 3,
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -140%)',
            fontSize: 9,
            fontWeight: 700,
            color: 'rgb(190, 70, 70)',
            letterSpacing: '0.04em',
            zIndex: 3,
            pointerEvents: 'none',
            background: 'rgba(255,255,255,0.9)',
            padding: '1px 6px',
          }}>{z.cutGuide}</div>
        </div>
        <div style={{ fontSize: 11.5, color: 'oklch(50% 0.01 90)', lineHeight: 1.45, maxWidth: 640, alignSelf: 'stretch' }}>
          {z.oneSheetHintShort}
        </div>
      </div>
    );
  }

  /** One physical sheet side (front or back) of an imposed/booklet layout. */
  function SheetSide({ side, plan, padded, photos, bgImages, project }) {
    const ratio = side.sheetMm.w / side.sheetMm.h;
    return (
      <div style={{
        position: 'relative',
        width: '100%',
        aspectRatio: String(ratio),
        background: 'oklch(96% 0.005 90)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.12)',
        border: '1px solid oklch(88% 0.005 90)',
      }}>
        {side.cells.map((cell, i) => {
          const pg = padded[cell.globalPage - 1];
          const panelProject = Object.assign({}, project, { format: Object.assign({}, plan.preset, { widthMm: cell.wMm, heightMm: cell.hMm }) });
          return (
            <div key={i} style={{
              position: 'absolute',
              left: (cell.xMm / side.sheetMm.w * 100) + '%',
              top: (cell.yMm / side.sheetMm.h * 100) + '%',
              width: (cell.wMm / side.sheetMm.w * 100) + '%',
              height: (cell.hMm / side.sheetMm.h * 100) + '%',
              overflow: 'hidden',
              background: '#fff',
            }}>
              <MiniPage page={pg} photos={photos} bgImages={bgImages} project={panelProject} fill />
              <div style={{
                position: 'absolute', left: 4, top: 3, fontSize: 10, fontWeight: 700,
                color: 'oklch(45% 0.02 260)', background: 'rgba(255,255,255,0.85)',
                padding: '1px 5px', borderRadius: 3, zIndex: 2, pointerEvents: 'none',
              }}>{cell.globalPage}</div>
            </div>
          );
        })}
        {side.guides.map((g, i) => {
          const isCut = g.kind === 'cut';
          const isVertical = g.x1 === g.x2;
          const lineStyle = isCut ? '2px dashed rgb(190,70,70)' : '1px dashed oklch(78% 0.01 90)';
          return isVertical ? (
            <div key={i} style={{
              position: 'absolute', left: (g.x1 / side.sheetMm.w * 100) + '%', top: 0, bottom: 0, width: 0,
              borderLeft: lineStyle, zIndex: 3, pointerEvents: 'none',
            }} />
          ) : (
            <div key={i} style={{
              position: 'absolute', top: (g.y1 / side.sheetMm.h * 100) + '%', left: 0, right: 0, height: 0,
              borderTop: lineStyle, zIndex: 3, pointerEvents: 'none',
            }} />
          );
        })}
      </div>
    );
  }

  /** Preview of the physical A4 sheets for an 'imposed' (saddle-stitch) format. */
  function SheetPreview({ project, photos, bgImages, lang }) {
    const z = C.STRINGS[lang].zine;
    const style = C.getZineStyle(project.styleId);
    const plan = C.buildSheetPlan(project, project.pages.length);
    const padded = C.padPagesForImposition(project.pages, style.paperColor, plan.pagesPerSheet);

    const sheets = [];
    plan.sides.forEach(side => {
      var sheet = sheets[side.sheetIndex];
      if (!sheet) sheet = sheets[side.sheetIndex] = { sheetIndex: side.sheetIndex };
      sheet[side.side] = side;
    });

    return (
      <div className="zine-sheet-preview" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', alignSelf: 'stretch' }}>{z.sheetsPreview}</div>
        {sheets.map(sheet => (
          <div key={sheet.sheetIndex} style={{ display: 'flex', gap: 14, width: '100%', maxWidth: 640 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: 'oklch(50% 0.01 90)', marginBottom: 4, textAlign: 'center' }}>{z.sheetWord} {sheet.sheetIndex + 1} — {z.sideFront}</div>
              <SheetSide side={sheet.front} plan={plan} padded={padded} photos={photos} bgImages={bgImages} project={project} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: 'oklch(50% 0.01 90)', marginBottom: 4, textAlign: 'center' }}>{z.sheetWord} {sheet.sheetIndex + 1} — {z.sideBack}</div>
              <SheetSide side={sheet.back} plan={plan} padded={padded} photos={photos} bgImages={bgImages} project={project} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  function ZinePreview({ project, photos, bgImages, lang }) {
    const mechanic = C.mechanicFor(project.format);
    if (mechanic === 'onesheet') {
      return <OnesheetPreview project={project} photos={photos} bgImages={bgImages} lang={lang} />;
    }
    if (mechanic === 'imposed') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <BookletPreview project={project} photos={photos} bgImages={bgImages} lang={lang} />
          <SheetPreview project={project} photos={photos} bgImages={bgImages} lang={lang} />
        </div>
      );
    }
    return <BookletPreview project={project} photos={photos} bgImages={bgImages} lang={lang} />;
  }

  C.BookletPreview = BookletPreview;
  C.OnesheetPreview = OnesheetPreview;
  C.SheetPreview = SheetPreview;
  C.ZinePreview = ZinePreview;
})(window.Collage);
