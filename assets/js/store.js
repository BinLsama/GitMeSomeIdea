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

  GMS.importJSON = async function (data) {
    if (!data || typeof data !== 'object' || (!data.profile && !data.cases)) {
      throw new Error('文件格式不正确，缺少 profile 或 cases 字段');
    }
    await GMS.clearAll();
    if (data.profile) await GMS.saveProfile(data.profile);
    if (Array.isArray(data.cases)) {
      for (var i = 0; i < data.cases.length; i++) await GMS.saveCase(data.cases[i]);
    }
    if (data.blobs && typeof data.blobs === 'object') {
      var ids = Object.keys(data.blobs);
      for (var k = 0; k < ids.length; k++) await GMS.saveBlob(ids[k], data.blobs[ids[k]]);
    }
    var theme = data.settings && data.settings.theme ? data.settings.theme : 'grid';
    if (!GMS.THEMES.some(function (t) { return t.id === theme; })) theme = 'grid';
    await GMS.setSetting('theme', theme);
    var coverStyle = data.settings && data.settings.coverStyle ? data.settings.coverStyle : 'minimal';
    if (['minimal', 'editorial', 'vivid'].indexOf(coverStyle) < 0) coverStyle = 'minimal';
    await GMS.setSetting('coverStyle', coverStyle);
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
