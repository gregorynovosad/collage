window.Collage = window.Collage || {};

(function (C) {
  function MiniPage({ page, photos, project, label, fill }) {
    const style = C.getZineStyle(project.styleId);
    const resolved = C.resolvePageLayout(page, style, project);
    const ratio = C.getPagePixelSize(project.format, { bleedMm: 0 }).ratio;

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
          background: page.background || style.paperColor,
          boxShadow: fill ? 'none' : '0 1px 10px rgba(0,0,0,0.1)',
          overflow: 'hidden',
          borderRadius: fill ? 0 : 2,
        }}>
          {resolved.imageSlots.map((slot, i) => {
            const a = page.images && page.images[i];
            const photo = a && a.photoId ? photos.find(p => p.id === a.photoId) : null;
            if (!photo) return null;
            return (
              <div key={i} style={{
                position: 'absolute',
                left: (slot.x * 100) + '%',
                top: (slot.y * 100) + '%',
                width: (slot.w * 100) + '%',
                height: (slot.h * 100) + '%',
                overflow: 'hidden',
              }}>
                <img src={photo.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            );
          })}
          {(page.texts || []).slice(0, 1).map(tx => (
            <div key={tx.id} style={{
              position: 'absolute',
              left: (tx.x * 100) + '%',
              top: (tx.y * 100) + '%',
              width: (tx.w * 100) + '%',
              fontSize: fill ? 7 : 8,
              textAlign: tx.align,
              color: tx.color,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
            }}>{tx.content}</div>
          ))}
        </div>
      </div>
    );
  }

  function BookletPreview({ project, photos, lang }) {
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
                <MiniPage page={sp.left} photos={photos} project={project} label={(sp.leftIndex + 1)} />
              ) : (
                <div style={{ flex: 1 }} />
              )
            )}
            {sp.right ? (
              <MiniPage page={sp.right} photos={photos} project={project} label={sp.kind === 'cover' ? z.cover : (sp.rightIndex + 1)} />
            ) : (
              <div style={{ flex: 1 }} />
            )}
          </div>
        ))}
      </div>
    );
  }

  /** Preview of the printable A4 landscape fold sheet (2×4 panels, top row upside-down). */
  function OnesheetPreview({ project, photos, lang }) {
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
                  <MiniPage page={page} photos={photos} project={panelProject} fill />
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

  function ZinePreview({ project, photos, lang, onesheet }) {
    if (onesheet) {
      return <OnesheetPreview project={project} photos={photos} lang={lang} />;
    }
    return <BookletPreview project={project} photos={photos} lang={lang} />;
  }

  C.BookletPreview = BookletPreview;
  C.OnesheetPreview = OnesheetPreview;
  C.ZinePreview = ZinePreview;
})(window.Collage);
