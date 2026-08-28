window.Collage = window.Collage || {};

(function (C) {
  var DB_NAME = 'collage-photo-db';
  var DB_VERSION = 1;
  var dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('zine')) db.createObjectStore('zine');
          if (!db.objectStoreNames.contains('collage')) db.createObjectStore('collage');
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) {
        reject(e);
      }
    });
    return dbPromise;
  }

  function logStorageUsage(store) {
    if (!(navigator.storage && navigator.storage.estimate)) return;
    navigator.storage.estimate().then(function (est) {
      var mb = function (b) { return ((b || 0) / 1e6).toFixed(1) + 'MB'; };
      console.log('[storage]', store, 'usage', mb(est.usage), '/ quota', mb(est.quota));
    }).catch(function () { /* ignore */ });
  }

  /** Resolves the stored value, or undefined if missing/unavailable. Never rejects. */
  C.dbGet = function dbGet(store, key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readonly');
        var req = tx.objectStore(store).get(key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function (e) {
      console.warn('[db] get failed', store, key, e);
      return undefined;
    });
  };

  /** Best-effort save. Failures (quota, unsupported, private browsing) are swallowed. */
  C.dbPut = function dbPut(store, key, value) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value, key);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    }).then(function () {
      logStorageUsage(store);
    }).catch(function (e) {
      console.warn('[db] put failed (autosave skipped)', store, key, e);
    });
  };

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () { /* ignore */ });
  }
})(window.Collage);
