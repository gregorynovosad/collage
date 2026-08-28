const { useState, useEffect } = React;

const THEMES = [
  { id: 'studio', label: 'Studio', swatchA: '#ffffff', swatchB: 'oklch(58% 0.14 260)' },
  { id: 'noir', label: 'Noir', swatchA: 'oklch(18% 0.006 270)', swatchB: 'oklch(78% 0.12 85)' },
  { id: 'graffiti', label: 'Graffiti', swatchA: 'oklch(95% 0.02 80)', swatchB: 'oklch(68% 0.22 35)' },
];

function ThemeSwitch({ theme, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {THEMES.map(th => (
        <button
          key={th.id}
          type="button"
          title={th.label}
          onClick={() => onChange(th.id)}
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            padding: 0,
            cursor: 'pointer',
            border: '1px solid rgba(0,0,0,0.15)',
            outline: theme === th.id ? '2px solid ' + th.swatchB : '2px solid transparent',
            outlineOffset: 2,
            background: 'linear-gradient(135deg, ' + th.swatchA + ' 50%, ' + th.swatchB + ' 50%)',
          }}
        />
      ))}
    </div>
  );
}

function ModeSwitch({ mode, onChange, lang }) {
  const t = Collage.STRINGS[lang];
  const ACCENT = Collage.ACCENT;
  const UI = Collage.UI;
  return (
    <div style={{ display: 'flex', border: '1px solid ' + UI.BORDER, borderRadius: 6, overflow: 'hidden' }}>
      <button
        type="button"
        onClick={() => onChange('collage')}
        style={{ padding: '6px 12px', fontSize: 12, fontWeight: mode === 'collage' ? 700 : 400, border: 'none', background: mode === 'collage' ? UI.ACCENT_SOFT : UI.SURFACE, color: mode === 'collage' ? ACCENT : 'inherit', cursor: 'pointer' }}
      >{t.modeCollage}</button>
      <button
        type="button"
        onClick={() => onChange('zine')}
        style={{ padding: '6px 12px', fontSize: 12, fontWeight: mode === 'zine' ? 700 : 400, border: 'none', borderLeft: '1px solid ' + UI.BORDER, background: mode === 'zine' ? UI.ACCENT_SOFT : UI.SURFACE, color: mode === 'zine' ? ACCENT : 'inherit', cursor: 'pointer' }}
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
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('collage-theme') || 'studio'; } catch (e) { return 'studio'; }
  });
  const [zineProject, setZineProject] = useState(() => Collage.createDefaultZineProject());
  const [zinePhotos, setZinePhotos] = useState([]);
  const [zineBgImages, setZineBgImages] = useState([]);
  const [hasLoadedZineSave, setHasLoadedZineSave] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang === 'ja' ? 'ja' : 'fr';
    try { localStorage.setItem('collage-lang', lang); } catch (e) { /* ignore */ }
  }, [lang]);

  useEffect(() => {
    try { localStorage.setItem('collage-mode', mode); } catch (e) { /* ignore */ }
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('collage-theme', theme); } catch (e) { /* ignore */ }
  }, [theme]);

  // Load the last-saved Zine project once on mount.
  useEffect(() => {
    let cancelled = false;
    Collage.dbGet('zine', 'current').then(saved => {
      if (cancelled || !saved) { setHasLoadedZineSave(true); return; }
      const restoredPhotos = (saved.photos || []).map(p => ({ id: p.id, url: URL.createObjectURL(p.blob), file: p.blob }));
      const restoredBgImages = (saved.bgImages || []).map(b => ({ id: b.id, url: URL.createObjectURL(b.blob), file: b.blob }));
      const pages = (saved.project && saved.project.pages) || [];
      Collage.seedIdCounters(
        restoredPhotos.map(p => p.id),
        pages.map(pg => pg.id),
        pages.flatMap(pg => (pg.texts || []).map(t => t.id)),
        restoredBgImages.map(b => b.id),
        pages.flatMap(pg => (pg.stickers || []).map(s => s.id))
      );
      setZineProject(saved.project);
      setZinePhotos(restoredPhotos);
      setZineBgImages(restoredBgImages);
      setHasLoadedZineSave(true);
    });
    return () => { cancelled = true; };
  }, []);

  // Debounced autosave: waits for the load above to finish first, so the
  // initial empty state can never race ahead and overwrite a real save.
  useEffect(() => {
    if (!hasLoadedZineSave) return;
    const save = () => {
      Collage.dbPut('zine', 'current', {
        project: zineProject,
        photos: zinePhotos.map(p => ({ id: p.id, blob: p.file })),
        bgImages: zineBgImages.map(b => ({ id: b.id, blob: b.file })),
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
  }, [hasLoadedZineSave, zineProject, zinePhotos, zineBgImages]);

  const onLangChange = (next) => setLang(next);

  const modeSwitch = (
    <ModeSwitch
      mode={mode}
      lang={lang}
      onChange={setMode}
    />
  );

  const themeSwitch = (
    <ThemeSwitch
      theme={theme}
      onChange={setTheme}
    />
  );

  const resetZine = () => {
    (zinePhotos || []).forEach(p => {
      if (p && p.url) try { URL.revokeObjectURL(p.url); } catch (e) { /* ignore */ }
    });
    (zineBgImages || []).forEach(b => {
      if (b && b.url) try { URL.revokeObjectURL(b.url); } catch (e) { /* ignore */ }
    });
    setZinePhotos([]);
    setZineBgImages([]);
    setZineProject(Collage.createDefaultZineProject());
  };

  if (mode === 'zine') {
    return (
      <Collage.ZineEditor
        lang={lang}
        onLangChange={onLangChange}
        modeSwitch={modeSwitch}
        themeSwitch={themeSwitch}
        project={zineProject}
        setProject={setZineProject}
        photos={zinePhotos}
        setPhotos={setZinePhotos}
        bgImages={zineBgImages}
        setBgImages={setZineBgImages}
        onResetZine={resetZine}
      />
    );
  }

  return (
    <Collage.CollageApp
      lang={lang}
      onLangChange={onLangChange}
      modeSwitch={modeSwitch}
      themeSwitch={themeSwitch}
    />
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
