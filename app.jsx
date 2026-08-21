const { useState, useEffect } = React;

function ModeSwitch({ mode, onChange, lang }) {
  const t = Collage.STRINGS[lang];
  const ACCENT = Collage.ACCENT;
  return (
    <div style={{ display: 'flex', border: '1px solid oklch(88% 0.005 90)', borderRadius: 6, overflow: 'hidden' }}>
      <button
        type="button"
        onClick={() => onChange('collage')}
        style={{ padding: '6px 12px', fontSize: 12, fontWeight: mode === 'collage' ? 700 : 400, border: 'none', background: mode === 'collage' ? 'oklch(94% 0.03 260)' : '#fff', color: mode === 'collage' ? ACCENT : 'inherit', cursor: 'pointer' }}
      >{t.modeCollage}</button>
      <button
        type="button"
        onClick={() => onChange('zine')}
        style={{ padding: '6px 12px', fontSize: 12, fontWeight: mode === 'zine' ? 700 : 400, border: 'none', borderLeft: '1px solid oklch(88% 0.005 90)', background: mode === 'zine' ? 'oklch(94% 0.03 260)' : '#fff', color: mode === 'zine' ? ACCENT : 'inherit', cursor: 'pointer' }}
      >{t.modeZine}</button>
    </div>
  );
}

function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('collage-lang') || 'fr'; } catch (e) { return 'fr'; }
  });
  const [mode, setMode] = useState(() => {
    try { return localStorage.getItem('collage-mode') || 'collage'; } catch (e) { return 'collage'; }
  });
  const [zineProject, setZineProject] = useState(() => Collage.createDefaultZineProject());
  const [zinePhotos, setZinePhotos] = useState([]);

  useEffect(() => {
    document.documentElement.lang = lang === 'ja' ? 'ja' : 'fr';
    try { localStorage.setItem('collage-lang', lang); } catch (e) { /* ignore */ }
  }, [lang]);

  useEffect(() => {
    try { localStorage.setItem('collage-mode', mode); } catch (e) { /* ignore */ }
  }, [mode]);

  const onLangChange = (next) => setLang(next);

  const modeSwitch = (
    <ModeSwitch
      mode={mode}
      lang={lang}
      onChange={setMode}
    />
  );

  const resetZine = () => {
    (zinePhotos || []).forEach(p => {
      if (p && p.url) try { URL.revokeObjectURL(p.url); } catch (e) { /* ignore */ }
    });
    setZinePhotos([]);
    setZineProject(Collage.createDefaultZineProject());
  };

  if (mode === 'zine') {
    return (
      <Collage.ZineEditor
        lang={lang}
        onLangChange={onLangChange}
        modeSwitch={modeSwitch}
        project={zineProject}
        setProject={setZineProject}
        photos={zinePhotos}
        setPhotos={setZinePhotos}
        onResetZine={resetZine}
      />
    );
  }

  return (
    <Collage.CollageApp
      lang={lang}
      onLangChange={onLangChange}
      modeSwitch={modeSwitch}
    />
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
