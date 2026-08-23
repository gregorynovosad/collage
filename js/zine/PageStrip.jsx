window.Collage = window.Collage || {};

(function (C) {
  const ACCENT = C.ACCENT;

  function pageLabel(page, index, z) {
    if (page.type === 'cover') return z.cover;
    if (page.type === 'back') return z.back;
    return z.content + (index + 1);
  }

  /** Horizontal page filmstrip under the photo strip. */
  function PageStrip({ pages, photos, selectedIndex, onSelect, onAdd, onDelete, onDuplicate, onReorder, canAdd, pageCountLabel, lang }) {
    const z = C.STRINGS[lang].zine;
    const [dragFrom, setDragFrom] = React.useState(null);
    const addEnabled = canAdd !== false;

    const onDragStart = (i, e) => {
      setDragFrom(i);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
    };

    const onDrop = (i, e) => {
      e.preventDefault();
      var from = dragFrom;
      if (from == null) {
        var raw = e.dataTransfer.getData('text/plain');
        from = raw !== '' ? parseInt(raw, 10) : null;
      }
      setDragFrom(null);
      if (from == null || isNaN(from) || from === i) return;
      onReorder(from, i);
    };

    return (
      <div className="zine-page-filmstrip" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 20px', borderBottom: '1px solid oklch(90% 0.005 90)', background: '#fff', overflowX: 'auto', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'oklch(50% 0.01 90)', flexShrink: 0 }}>
          {z.pages}{pageCountLabel ? ' ' + pageCountLabel : ''}
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!addEnabled}
          title={addEnabled ? z.addPage : z.pageLimitHint}
          style={{ flexShrink: 0, width: 40, height: 52, borderRadius: 6, border: '1.5px dashed oklch(75% 0.01 90)', background: '#fff', fontSize: 18, cursor: addEnabled ? 'pointer' : 'default', color: 'oklch(50% 0.01 90)', opacity: addEnabled ? 1 : 0.4 }}
        >+</button>
        {pages.map((page, i) => {
          var firstImg = null;
          var keys = Object.keys(page.images || {});
          if (keys.length) {
            var a = page.images[keys[0]];
            firstImg = photos.find(function (p) { return p.id === a.photoId; });
          }
          var selected = selectedIndex === i;
          var spreadSide = page.images && page.images[0] && page.images[0].spread;
          return (
            <div
              key={page.id}
              draggable="true"
              onDragStart={e => onDragStart(i, e)}
              onDragOver={e => e.preventDefault()}
              onDrop={e => onDrop(i, e)}
              onClick={() => onSelect(i)}
              style={{
                flexShrink: 0,
                width: 40,
                height: 52,
                borderRadius: 6,
                border: '2px solid ' + (selected ? ACCENT : 'oklch(88% 0.005 90)'),
                background: page.background || '#fff',
                cursor: 'grab',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {firstImg ? (
                <img src={firstImg.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
          );
        })}
        <div style={{ flex: 1 }} />
        <button type="button" onClick={onDuplicate} disabled={selectedIndex == null || !addEnabled} className="app-btn" style={{ padding: '6px 10px', fontSize: 12 }} title={addEnabled ? z.duplicatePage : z.pageLimitHint}>{z.duplicatePage}</button>
        <button type="button" onClick={onDelete} disabled={selectedIndex == null || pages.length <= 1} className="app-btn-danger" style={{ padding: '6px 10px', fontSize: 12 }} title="Delete">{z.deletePage}</button>
      </div>
    );
  }

  C.PageStrip = PageStrip;
})(window.Collage);
