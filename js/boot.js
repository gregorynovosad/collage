/**
 * Loads JSX scripts in order via Babel standalone so components exist
 * before app.jsx mounts. Plain JS modules are already loaded via <script>.
 */
(function () {
  var scripts = [
    'js/collage/CollageApp.jsx',
    'js/zine/PageStrip.jsx',
    'js/zine/PageCanvas.jsx',
    'js/zine/BookletPreview.jsx',
    'js/zine/ZineEditor.jsx',
    'app.jsx',
  ];

  function loadOne(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error('Failed to load ' + url + ' (' + res.status + ')');
      return res.text();
    }).then(function (code) {
      var transformed = Babel.transform(code, {
        presets: ['react'],
        filename: url,
      }).code;
      // eslint-disable-next-line no-eval
      (0, eval)(transformed);
    });
  }

  scripts.reduce(function (chain, url) {
    return chain.then(function () { return loadOne(url); });
  }, Promise.resolve()).catch(function (err) {
    console.error(err);
    var root = document.getElementById('root');
    if (root) {
      root.textContent = 'Failed to load app: ' + (err && err.message ? err.message : err);
    }
  });
})();
