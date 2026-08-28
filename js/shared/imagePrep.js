window.Collage = window.Collage || {};

(function (C) {
  // Long-edge cap in px, only kicks in above this size. Chosen to clear the
  // app's largest real export target (a4l print = 3508px, see FORMATS in
  // shared/layouts.js) with headroom, while still capping 40-100MP raw
  // phone/camera originals (routinely 6000-9000px+). Ordinary photos never
  // hit this cap.
  C.IMAGE_INGEST_MAX_DIM = 4000;
  // Matches the re-encode quality already used in zine/exportPdf.js.
  C.IMAGE_INGEST_QUALITY = 0.92;

  function decode(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
        return decodeViaImageElement(file);
      });
    }
    return decodeViaImageElement(file);
  }

  function decodeViaImageElement(file) {
    var url = URL.createObjectURL(file);
    return C.loadImage(url).then(function (img) {
      URL.revokeObjectURL(url);
      return img;
    }, function (err) {
      URL.revokeObjectURL(url);
      throw err;
    });
  }

  /**
   * Normalizes a just-added photo to JPEG for storage. Keeps the original
   * resolution and aspect ratio untouched unless the file exceeds maxDim,
   * and skips re-encoding entirely if the file is already a JPEG within
   * that cap (so already-JPEG photos are stored byte-for-byte unchanged).
   * Resolves the original File unchanged on any decode/encode failure
   * (e.g. an unsupported format), never rejects.
   */
  C.prepareIngestPhoto = function prepareIngestPhoto(file, opts) {
    opts = opts || {};
    var maxDim = opts.maxDim || C.IMAGE_INGEST_MAX_DIM;
    var quality = opts.quality != null ? opts.quality : C.IMAGE_INGEST_QUALITY;
    var beforeSize = file.size;
    var isJpeg = file.type === 'image/jpeg' || file.type === 'image/jpg';

    return decode(file).then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      var scale = Math.min(1, maxDim / Math.max(w, h));

      if (isJpeg && scale === 1) {
        if (img.close) img.close();
        console.log('[imagePrep]', file.name, (beforeSize / 1024).toFixed(0) + 'KB', '(kept as-is)');
        return file;
      }

      var outW = Math.max(1, Math.round(w * scale));
      var outH = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      canvas.getContext('2d').drawImage(img, 0, 0, outW, outH);
      if (img.close) img.close();

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            console.warn('[imagePrep] encode failed, keeping original', file.name);
            resolve(file);
            return;
          }
          var name = (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg';
          var out = new File([blob], name, {
            type: 'image/jpeg',
            lastModified: file.lastModified || Date.now(),
          });
          console.log(
            '[imagePrep]', file.name, (beforeSize / 1024).toFixed(0) + 'KB', '->', (out.size / 1024).toFixed(0) + 'KB',
            scale < 1 ? ('resized ' + w + 'x' + h + ' -> ' + outW + 'x' + outH) : 'reencoded only'
          );
          resolve(out);
        }, 'image/jpeg', quality);
      });
    }).catch(function (e) {
      console.warn('[imagePrep] decode failed, keeping original', file.name, e);
      return file;
    });
  };
})(window.Collage);
