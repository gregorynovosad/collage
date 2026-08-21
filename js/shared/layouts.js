window.Collage = window.Collage || {};

(function (C) {
  C.TEMPLATES = [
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

  C.FORMATS = [
    { id: 'square', ratio: 1 },
    { id: 'portrait', ratio: 3 / 4 },
    { id: 'landscape', ratio: 4 / 3 },
    { id: 'story', ratio: 9 / 16 },
    { id: 'a4p', ratio: 210 / 297, print: { w: 2480, h: 3508 } },
    { id: 'a4l', ratio: 297 / 210, print: { w: 3508, h: 2480 } },
    { id: 'a5p', ratio: 148 / 210, print: { w: 1748, h: 2480 } },
    { id: 'a5l', ratio: 210 / 148, print: { w: 2480, h: 1748 } },
  ];

  C.getTemplate = function getTemplate(id) {
    return C.TEMPLATES.find(function (x) { return x.id === id; }) || C.TEMPLATES[0];
  };

  C.getFormat = function getFormat(id) {
    return C.FORMATS.find(function (f) { return f.id === id; }) || C.FORMATS[0];
  };
})(window.Collage);
