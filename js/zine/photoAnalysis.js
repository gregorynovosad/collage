window.Collage = window.Collage || {};

(function (C) {
  function sampleBrightness(img) {
    var size = 32;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, size, size);
    var data = ctx.getImageData(0, 0, size, size).data;
    var sum = 0;
    var n = size * size;
    for (var i = 0; i < data.length; i += 4) {
      sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
    return sum / n;
  }

  C.analyzePhoto = async function analyzePhoto(photo) {
    var img = await C.loadImage(photo.url);
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var ratio = w / h;
    var orientation = ratio > 1.05 ? 'landscape' : (ratio < 0.95 ? 'portrait' : 'square');
    var brightness = sampleBrightness(img);
    var date = photo.file && photo.file.lastModified ? new Date(photo.file.lastModified) : null;
    return {
      photoId: photo.id,
      width: w,
      height: h,
      ratio: ratio,
      orientation: orientation,
      brightness: brightness,
      date: date,
    };
  };

  C.analyzePhotos = async function analyzePhotos(photos) {
    var results = [];
    for (var i = 0; i < photos.length; i++) {
      try {
        results.push(await C.analyzePhoto(photos[i]));
      } catch (e) {
        results.push({
          photoId: photos[i].id,
          width: 1,
          height: 1,
          ratio: 1,
          orientation: 'square',
          brightness: 128,
          date: null,
        });
      }
    }
    return results;
  };

  C.pickHeroPhotoId = function pickHeroPhotoId(analyses) {
    if (!analyses.length) return null;
    var scored = analyses.map(function (a) {
      var orientScore = a.orientation === 'landscape' ? 3 : (a.orientation === 'square' ? 2 : 1);
      var brightScore = 1 - Math.min(1, Math.abs(a.brightness - 140) / 140);
      return { id: a.photoId, score: orientScore + brightScore };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored[0].id;
  };

  C.formatAnalysisDate = function formatAnalysisDate(date) {
    if (!date) return '';
    try {
      return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };
})(window.Collage);
