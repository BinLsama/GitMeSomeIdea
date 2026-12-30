/* GitMeSomeIdea · 公共交互：主题切换、反馈、导入导出、打印 */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  var toastEl, veilEl, modalEl, confirmResolve = null;

  function ensureUI() {
    if (toastEl) return;
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);

    veilEl = document.createElement('div');
    veilEl.className = 'veil';
    veilEl.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">' +
      '<h3 id="confirmTitle">确认操作</h3><p id="confirmText"></p>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-sm" id="confirmCancel">取消</button>' +
      '<button type="button" class="btn btn-sm btn-primary" id="confirmOk">确认</button>' +
      '</div></div>';
    document.body.appendChild(veilEl);
    modalEl = veilEl.querySelector('.modal-card');

    document.getElementById('confirmCancel').addEventListener('click', function () {
      closeConfirm(false);
    });
    document.getElementById('confirmOk').addEventListener('click', function () {
      closeConfirm(true);
    });
    veilEl.addEventListener('click', function (e) {
      if (e.target === veilEl) closeConfirm(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && veilEl.classList.contains('open')) closeConfirm(false);
    });
  }

  var toastTimer = null;
  GMS.toast = function (msg) {
    ensureUI();
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  };

  function closeConfirm(result) {
    veilEl.classList.remove('open');
    if (confirmResolve) {
      var fn = confirmResolve;
      confirmResolve = null;
      fn(result);
    }
  }

  GMS.confirm = function (title, text, okText) {
    ensureUI();
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmText').textContent = text;
    document.getElementById('confirmOk').textContent = okText || '确认';
    veilEl.classList.add('open');
    return new Promise(function (resolve) { confirmResolve = resolve; });
  };

  GMS.applyTheme = async function (theme) {
    var valid = GMS.THEMES.some(function (t) { return t.id === theme; });
    var id = valid ? theme : 'grid';
    document.documentElement.setAttribute('data-theme', id);
    await GMS.setSetting('theme', id);
    document.querySelectorAll('[data-theme-pick]').forEach(function (card) {
      card.classList.toggle('active', card.getAttribute('data-theme-pick') === id);
    });
    return id;
  };

  GMS.printSheet = function (html) {
    var sheet = document.getElementById('printSheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'printSheet';
      document.body.appendChild(sheet);
    }
    sheet.innerHTML = html;
    document.body.classList.add('printing');
    setTimeout(function () { window.print(); }, 80);
    window.addEventListener('afterprint', function handler() {
      document.body.classList.remove('printing');
      window.removeEventListener('afterprint', handler);
    });
  };

  GMS.markInvalid = function (field, message) {
    if (!field) return;
    field.classList.add('invalid');
    var err = field.querySelector('.field-error');
    if (err) err.textContent = message;
  };

  GMS.clearInvalid = function (root) {
    (root || document).querySelectorAll('.field.invalid').forEach(function (f) {
      f.classList.remove('invalid');
      var err = f.querySelector('.field-error');
      if (err) err.textContent = '';
    });
  };

  function bindCommon() {
    document.querySelectorAll('[data-theme-pick]').forEach(function (card) {
      card.addEventListener('click', async function () {
        var id = card.getAttribute('data-theme-pick');
        await GMS.applyTheme(id);
        var t = GMS.THEMES.find(function (x) { return x.id === id; });
        GMS.toast('已切换至「' + (t ? t.name : id) + '」模板，全站同步生效');
      });
    });

    document.querySelectorAll('[data-action="restore-sample"]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var ok = await GMS.confirm('恢复示例数据', '将用示例「埃文斯李 / EvansLee」覆盖当前浏览器中的全部内容，确定继续吗？', '恢复示例');
        if (!ok) return;
        try {
          await GMS.loadSample();
          await GMS.applyTheme(GMS.SAMPLE.settings.theme);
          GMS.toast('已恢复脱敏示例数据');
          setTimeout(function () { location.reload(); }, 350);
        } catch (e) { GMS.toast('恢复失败：' + e.message); }
      });
    });

    document.querySelectorAll('[data-action="clear-all"]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var ok = await GMS.confirm('清空本地数据', '将删除本网站在浏览器中的全部个人资料、STAR 案例与凭证图片，且无法撤销。确定继续吗？', '清空数据');
        if (!ok) return;
        try {
          await GMS.clearAll();
          await GMS.applyTheme('grid');
          GMS.toast('已清空浏览器中的全部数据');
          setTimeout(function () { location.reload(); }, 350);
        } catch (e) { GMS.toast('清空失败：' + e.message); }
      });
    });

    document.querySelectorAll('[data-action="export-json"]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try {
          var data = await GMS.exportJSON();
          GMS.download('GitMeSomeIdea-data-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 2));
          GMS.toast('已导出 JSON 备份，请自行保管下载文件');
        } catch (e) { GMS.toast('导出失败：' + e.message); }
      });
    });

    var fileInput = document.getElementById('importFile');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file'; fileInput.id = 'importFile';
      fileInput.accept = 'application/json,.json'; fileInput.hidden = true;
      document.body.appendChild(fileInput);
    }
    document.querySelectorAll('[data-action="import-json"]').forEach(function (btn) {
      btn.addEventListener('click', function () { fileInput.click(); });
    });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!f) return;
      var reader = new FileReader();
      reader.onload = async function () {
        try {
          var data = JSON.parse(reader.result);
          await GMS.importJSON(data);
          GMS.toast('导入成功，正在刷新页面');
          setTimeout(function () { location.reload(); }, 350);
        } catch (e) { GMS.toast('导入失败：' + e.message); }
      };
      reader.onerror = function () { GMS.toast('文件读取失败'); };
      reader.readAsText(f, 'utf-8');
    });
  }

  GMS.ready = function (callback) {
    function start() {
      ensureUI();
      GMS.open().then(async function () {
        var profile = await GMS.getProfile();
        var cases = await GMS.getCases();
        var firstVisit = !profile && cases.length === 0;
        if (firstVisit) {
          await GMS.loadSample();
          GMS.toast('已载入脱敏示例数据，可直接修改或清空');
        }
        var theme = await GMS.getSetting('theme', 'grid');
        await GMS.applyTheme(theme);
        bindCommon();
        callback();
      }).catch(function (e) {
        GMS.toast('本地存储不可用：' + e.message);
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else { start(); }
  };
})(window.GMS);
