window.Collage = window.Collage || {};

(function (C) {
  const ACCENT = C.ACCENT;
  const UI = C.UI;

  function pageLabel(page, index, z) {
    if (page.type === 'cover') return z.cover;
    if (page.type === 'back') return z.back;
    return z.content + (index + 1);
  }

  /** Horizontal page filmstrip under the photo strip. */
  function PageStrip({ pages, photos, bgImages, selectedIndex, onSelect, onAdd, onDelete, onDuplicate, onReorder, onDropPhoto, canAdd, pageCountLabel, lang }) {
    const z = C.STRINGS[lang].zine;
    const [dragFrom, setDragFrom] = React.useState(null);
    const [dropAt, setDropAt] = React.useState(null);
    const addEnabled = canAdd !== false;

    const onDragStart = (i, e) => {
      setDragFrom(i);
      setDropAt(null);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
    };

    const onDragEnd = () => {
      setDragFrom(null);
      setDropAt(null);
    };

    // Boundary index (0..pages.length) into the *original* page order where the
    // dragged page would land, based on which half of the hovered thumbnail the
    // pointer is over.
    const onDragOverItem = (i, e) => {
      e.preventDefault();
      var rect = e.currentTarget.getBoundingClientRect();
      var before = (e.clientX - rect.left) < rect.width / 2;
      setDropAt(before ? i : i + 1);
    };

    const onDrop = (i, e) => {
      e.preventDefault();
      var boundary = dropAt != null ? dropAt : i;
      var from = dragFrom;
      var raw = from == null ? e.dataTransfer.getData('text/plain') : null;
      setDragFrom(null);
      setDropAt(null);
      if (from == null && raw && raw.indexOf('p') === 0) {
        // Dropped a photo (from the photo strip) onto this page thumbnail, not a page being reordered.
        onDropPhoto && onDropPhoto(i, raw);
        return;
      }
      if (from == null) from = raw !== '' ? parseInt(raw, 10) : null;
      if (from == null || isNaN(from)) return;
      var to = boundary > from ? boundary - 1 : boundary;
      if (to === from) return;
      onReorder(from, to);
    };

    const marker = (
      <div style={{ flexShrink: 0, width: 3, height: 52, borderRadius: 2, background: ACCENT }} />
    );
    var showMarkerAt = function (boundary) {
      return dragFrom != null && dropAt === boundary && boundary !== dragFrom && boundary !== dragFrom + 1;
    };

    return (
      <div className="zine-page-filmstrip" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 20px', borderBottom: '1px solid ' + UI.BORDER_STRONG, background: UI.SURFACE, overflowX: 'auto', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: UI.TEXT_FAINT, flexShrink: 0 }}>
          {z.pages}{pageCountLabel ? ' ' + pageCountLabel : ''}
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!addEnabled}
          title={addEnabled ? z.addPage : z.pageLimitHint}
          style={{ flexShrink: 0, width: 40, height: 52, borderRadius: 6, border: '1.5px dashed ' + UI.BORDER_DASHED, background: UI.SURFACE, fontSize: 18, cursor: addEnabled ? 'pointer' : 'default', color: UI.TEXT_FAINT, opacity: addEnabled ? 1 : 0.4 }}
        >+</button>
        {pages.map((page, i) => {
          var firstImg = null;
          var keys = Object.keys(page.images || {});
          if (keys.length) {
            var a = page.images[keys[0]];
            firstImg = photos.find(function (p) { return p.id === a.photoId; });
          }
          var bgImg = page.backgroundImageId ? (bgImages || []).find(function (b) { return b.id === page.backgroundImageId; }) : null;
          var selected = selectedIndex === i;
          var spreadSide = page.images && page.images[0] && page.images[0].spread;
          return (
            <React.Fragment key={page.id}>
              {showMarkerAt(i) && marker}
              <div
              draggable="true"
              onDragStart={e => onDragStart(i, e)}
              onDragOver={e => onDragOverItem(i, e)}
              onDrop={e => onDrop(i, e)}
              onDragEnd={onDragEnd}
              onClick={() => onSelect(i)}
              style={{
                flexShrink: 0,
                width: 40,
                height: 52,
                borderRadius: 6,
                border: '2px solid ' + (selected ? ACCENT : UI.BORDER),
                background: page.background || '#fff',
                cursor: 'grab',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {firstImg ? (
                <img src={firstImg.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : bgImg ? (
                <img src={bgImg.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', background: 'oklch(94% 0.005 90)' }} />
              )}
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '1px 2px', background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 8, textAlign: 'center', lineHeight: 1.2 }}>
                {pageLabel(page, i, z)}
              </div>
              {spreadSide && (
                <div style={{
                  position: 'absolute',
                  top: 2,
                  left: spreadSide === 'left' ? 'auto' : 2,
                  right: spreadSide === 'left' ? 2 : 'auto',
                  fontSize: 9,
                  lineHeight: 1,
                  color: '#fff',
                  background: 'rgba(0,0,0,0.55)',
                  borderRadius: 3,
                  padding: '1px 2px',
                }}>{spreadSide === 'left' ? '→' : '←'}</div>
              )}
              </div>
            </React.Fragment>
          );
        })}
        {showMarkerAt(pages.length) && marker}
        <div style={{ flex: 1 }} />
        <button type="button" onClick={onDuplicate} disabled={selectedIndex == null || !addEnabled} className="app-btn" style={{ padding: '6px 10px', fontSize: 12 }} title={addEnabled ? z.duplicatePage : z.pageLimitHint}>{z.duplicatePage}</button>
        <button type="button" onClick={onDelete} disabled={selectedIndex == null || pages.length <= 1} className="app-btn-danger" style={{ padding: '6px 10px', fontSize: 12 }} title="Delete">{z.deletePage}</button>
      </div>
    );
  }

  C.PageStrip = PageStrip;
})(window.Collage);
