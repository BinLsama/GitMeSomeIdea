/* GitMeSomeIdea · IndexedDB 本地数据层（不上传、不持久化到服务器） */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  var db = null;
  var STORES = ['profile', 'cases', 'blobs', 'settings'];

  function req(r) {
    return new Promise(function (resolve, reject) {
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }

  function txDone(t) {
    return new Promise(function (resolve, reject) {
      t.oncomplete = function () { resolve(); };
      t.onerror = function () { reject(t.error); };
      t.onabort = function () { reject(t.error || new Error('transaction aborted')); };
    });
  }

  GMS.open = function () {
    if (db) return Promise.resolve(db);
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('当前浏览器不支持 IndexedDB'));
        return;
      }
      var r = indexedDB.open(GMS.DB_NAME, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        STORES.forEach(function (name) {
          if (!d.objectStoreNames.contains(name)) {
            d.createObjectStore(name, { keyPath: name === 'settings' ? 'key' : 'id' });
          }
        });
      };
      r.onsuccess = function () { db = r.result; resolve(db); };
      r.onerror = function () { reject(r.error); };
      r.onblocked = function () { reject(new Error('数据库被其他标签页占用，请关闭其他页面后重试')); };
    });
  };

  function store(name, mode) {
    return db.transaction(name, mode).objectStore(name);
  }

  GMS.getProfile = async function () {
    await GMS.open();
    var rec = await req(store('profile', 'readonly').get('main'));
    return rec ? GMS.normalizeProfile(rec) : null;
  };

  GMS.saveProfile = async function (profile) {
    await GMS.open();
    var clean = GMS.normalizeProfile(profile);
    var t = db.transaction('profile', 'readwrite');
    t.objectStore('profile').put(Object.assign({ id: 'main' }, clean));
    await txDone(t);
    return clean;
  };

  GMS.getCases = async function () {
    await GMS.open();
    var list = await req(store('cases', 'readonly').getAll());
    return (list || []).map(GMS.normalizeCase);
  };

  GMS.saveCase = async function (item) {
    await GMS.open();
    var clean = GMS.normalizeCase(item);
    var t = db.transaction('cases', 'readwrite');
    t.objectStore('cases').put(clean);
    await txDone(t);
    return clean;
  };

  GMS.deleteCase = async function (id) {
    await GMS.open();
    var t = db.transaction('cases', 'readwrite');
    t.objectStore('cases').delete(id);
    await txDone(t);
  };

  GMS.getSetting = async function (key, fallback) {
    await GMS.open();
    var rec = await req(store('settings', 'readonly').get(key));
    return rec ? rec.value : fallback;
  };

  GMS.setSetting = async function (key, value) {
    await GMS.open();
    var t = db.transaction('settings', 'readwrite');
    t.objectStore('settings').put({ key: key, value: value });
    await txDone(t);
  };

  GMS.getBlobs = async function () {
    await GMS.open();
    var list = await req(store('blobs', 'readonly').getAll());
    var map = {};
    (list || []).forEach(function (x) { map[x.id] = x.dataUrl; });
    return map;
  };

  GMS.saveBlob = async function (id, dataUrl) {
    await GMS.open();
    var t = db.transaction('blobs', 'readwrite');
    t.objectStore('blobs').put({ id: id, dataUrl: dataUrl });
    await txDone(t);
  };

  GMS.deleteBlob = async function (id) {
    await GMS.open();
    var t = db.transaction('blobs', 'readwrite');
    t.objectStore('blobs').delete(id);
    await txDone(t);
  };

  GMS.clearAll = async function () {
    await GMS.open();
    var t = db.transaction(STORES, 'readwrite');
    STORES.forEach(function (name) { t.objectStore(name).clear(); });
    await txDone(t);
  };

  GMS.exportJSON = async function () {
    var profile = await GMS.getProfile();
    var cases = await GMS.getCases();
    var blobs = await GMS.getBlobs();
    var theme = await GMS.getSetting('theme', 'grid');
    var coverStyle = await GMS.getSetting('coverStyle', 'minimal');
    return {
      schemaVersion: GMS.SCHEMA_VERSION,
      settings: { theme: theme, coverStyle: coverStyle },
      profile: profile || GMS.emptyProfile(),
      cases: cases,
      blobs: blobs
    };
  };

  var DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

  GMS.importJSON = async function (data) {
    if (!data || typeof data !== 'object' || (!data.profile && !data.cases)) {
      throw new Error('文件格式不正确，缺少 profile 或 cases 字段');
    }
    // 先完整归一化并校验，再以单个事务原子替换，避免中途失败清空原有数据
    var profile = GMS.normalizeProfile(data.profile || {});
    var cases = Array.isArray(data.cases) ? data.cases.map(GMS.normalizeCase) : [];
    var seenCaseIds = {};
    cases = cases.map(function (c) {
      if (seenCaseIds[c.id]) c.id = GMS.uid('case');
      seenCaseIds[c.id] = true;
      return c;
    });
    var blobs = {};
    if (data.blobs && typeof data.blobs === 'object') {
      var ids = Object.keys(data.blobs);
      if (ids.length > GMS.IMAGE_LIMIT) {
        throw new Error('图片数量超过上限（最多 ' + GMS.IMAGE_LIMIT + ' 张），未导入');
      }
      var total = 0;
      for (var i = 0; i < ids.length; i++) {
        var k = ids[i], val = data.blobs[k];
        if (typeof val !== 'string' || !DATA_URL_RE.test(val)) {
          throw new Error('图片数据格式无效（' + k + '），未导入');
        }
        total += Math.round(val.length * 0.75);
        blobs[k] = val;
      }
      if (total > GMS.IMAGE_TOTAL_BYTES) {
        throw new Error('图片总大小超过 3MB 配额，未导入');
      }
    }
    var theme = data.settings && data.settings.theme ? data.settings.theme : 'grid';
    if (!GMS.THEMES.some(function (t) { return t.id === theme; })) theme = 'grid';
    var coverStyle = data.settings && data.settings.coverStyle ? data.settings.coverStyle : 'minimal';
    if (['minimal', 'editorial', 'vivid'].indexOf(coverStyle) < 0) coverStyle = 'minimal';

    await GMS.open();
    var t = db.transaction(STORES, 'readwrite');
    STORES.forEach(function (name) { t.objectStore(name).clear(); });
    t.objectStore('profile').put(Object.assign({ id: 'main' }, profile));
    cases.forEach(function (c) { t.objectStore('cases').put(c); });
    Object.keys(blobs).forEach(function (k) { t.objectStore('blobs').put({ id: k, dataUrl: blobs[k] }); });
    t.objectStore('settings').put({ key: 'theme', value: theme });
    t.objectStore('settings').put({ key: 'coverStyle', value: coverStyle });
    await txDone(t);
  };

  GMS.loadSample = async function () {
    await GMS.importJSON(GMS.SAMPLE);
  };

  GMS.download = function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  };
})(window.GMS);
