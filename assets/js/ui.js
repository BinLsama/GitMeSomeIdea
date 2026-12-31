/* GitMeSomeIdea · 通用 UI 工具：日期格式、图片配额、压缩、顶部主题下拉、数据管理菜单 */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  function pad2(n) { return ('0' + n).slice(-2); }

  /* ---------- 日期 / 时间：全站统一 YYYY-MM / YYYY-MM-DD / HH:MM ---------- */
  GMS.fmtTime = function (d) {
    d = d || new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  };

  GMS.todayStr = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  };

  /* 起止年月：2025-03 ~ 2025-07 / 2025-03 ~ 至今 */
  GMS.fmtRange = function (start, end, ongoing) {
    var s = String(start || '').trim();
    var e = String(end || '').trim();
    if (!s && !e) return '';
    if (s && e) return s + ' ~ ' + e;
    if (s) return s + ' ~ ' + (ongoing || '至今');
    return e;
  };

  /* ---------- 图片压缩与配额 ---------- */
  GMS.blobBytes = function (dataUrl) {
    return Math.round((dataUrl || '').length * 0.75);
  };

  GMS.blobUsage = function (blobs) {
    var keys = Object.keys(blobs || {});
    var bytes = 0;
    keys.forEach(function (k) { bytes += GMS.blobBytes(blobs[k]); });
    return { count: keys.length, bytes: bytes };
  };

  GMS.quotaText = function (usage) {
    return '全站已用 ' + usage.count + '/' + GMS.IMAGE_LIMIT + ' 张 · ' +
      (usage.bytes / 1048576).toFixed(2) + '/' + (GMS.IMAGE_TOTAL_BYTES / 1048576).toFixed(1) + ' MB';
  };

  /* 压缩为 JPEG dataURL；maxEdge 为最长边像素，quality 默认 0.78 */
  GMS.compressImage = function (file, maxEdge, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('未选择图片')); return; }
      if (file.size > GMS.IMAGE_MAX_BYTES) { reject(new Error('单张图片不能超过 5MB：' + file.name)); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('读取图片失败')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('图片解析失败：' + file.name)); };
        img.onload = function () {
          var max = maxEdge || 1600, w = img.width, h = img.height;
          var scale = Math.min(1, max / Math.max(w, h));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  /* ---------- 顶部主题下拉（四页统一） ---------- */
  GMS.mountThemePicker = function (opts) {
    opts = opts || {};
    var host = document.querySelector('.topbar-inner');
    if (!host || host.querySelector('.theme-pick')) return null;
    var themes = GMS.THEMES || [];
    var wrap = document.createElement('div');
    wrap.className = 'theme-pick';
    wrap.innerHTML =
      '<button type="button" class="theme-pick-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="切换模板主题">' +
      '<span class="theme-pick-dot" aria-hidden="true"></span>' +
      '<span class="theme-pick-name">模板主题</span>' +
      (GMS.icon ? GMS.icon('chevron') : '') +
      '</button>' +
      '<div class="theme-menu" role="listbox" aria-label="模板主题">' +
      themes.map(function (t) {
        return '<button type="button" role="option" class="theme-opt" data-theme-opt="' + t.id + '">' +
          '<span class="theme-swatch" data-sw="' + t.id + '" aria-hidden="true"></span>' +
          '<span class="theme-opt-text"><b>' + t.name + '</b><small>' + t.desc + '</small></span>' +
          '</button>';
      }).join('') +
      '</div>';
    var status = host.querySelector('.save-status');
    if (status) host.insertBefore(wrap, status); else host.appendChild(wrap);

    var btn = wrap.querySelector('.theme-pick-btn');
    var nameEl = wrap.querySelector('.theme-pick-name');

    function syncLabel(id) {
      var t = themes.find(function (x) { return x.id === id; });
      if (nameEl) nameEl.textContent = t ? t.name : '模板主题';
      wrap.querySelectorAll('.theme-opt').forEach(function (b) {
        var on = b.getAttribute('data-theme-opt') === id;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    function close() {
      wrap.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
    function toggle() {
      var open = wrap.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    wrap.querySelectorAll('.theme-opt').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-theme-opt');
        close();
        await GMS.applyTheme(id);
        var t = themes.find(function (x) { return x.id === id; });
        if (opts.onPick) opts.onPick(id, t);
        else if (GMS.toast) GMS.toast('已切换至「' + (t ? t.name : id) + '」模板，全站同步');
      });
    });

    syncLabel(document.documentElement.getAttribute('data-theme') || 'grid');
    document.addEventListener('gms:theme', function (e) {
      syncLabel((e.detail && e.detail.theme) || document.documentElement.getAttribute('data-theme') || 'grid');
    });
    return wrap;
  };

  /* ---------- 数据管理下拉：点击菜单项后自动收起 ---------- */
  document.addEventListener('click', function (e) {
    var item = e.target.closest && e.target.closest('.data-menu .menu-item');
    if (!item) return;
    var details = item.closest('details');
    if (details) setTimeout(function () { details.open = false; }, 0);
  });
  document.addEventListener('toggle', function () {
    document.querySelectorAll('details.data-menu[open]').forEach(function (d) {
      if (!d.contains(document.activeElement)) return;
    });
  }, true);
})(window.GMS);
