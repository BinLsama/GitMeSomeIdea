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

  var confirmQueue = [];
  function pumpConfirm() {
    if (confirmResolve || !confirmQueue.length) return;
    var item = confirmQueue.shift();
    confirmResolve = item.resolve;
    document.getElementById('confirmTitle').textContent = item.title;
    document.getElementById('confirmText').textContent = item.text;
    document.getElementById('confirmOk').textContent = item.okText;
    veilEl.classList.add('open');
  }
  function closeConfirm(result) {
    veilEl.classList.remove('open');
    if (confirmResolve) {
      var fn = confirmResolve;
      confirmResolve = null;
      fn(result);
    }
    pumpConfirm();
  }

  GMS.confirm = function (title, text, okText) {
    ensureUI();
    return new Promise(function (resolve) {
      confirmQueue.push({ title: title, text: text, okText: okText || '确认', resolve: resolve });
      pumpConfirm();
    });
  };

  GMS.applyTheme = async function (theme) {
    var valid = GMS.THEMES.some(function (t) { return t.id === theme; });
    var id = valid ? theme : 'grid';
    document.documentElement.setAttribute('data-theme', id);
    try { await GMS.setSetting('theme', id); } catch (e) {}
    document.querySelectorAll('[data-theme-pick]').forEach(function (card) {
      card.classList.toggle('active', card.getAttribute('data-theme-pick') === id);
    });
    if (GMS.syncPageColors) { try { await GMS.syncPageColors(id); } catch (e) {} }
    if (GMS.refreshPageColorPanel) { try { GMS.refreshPageColorPanel(); } catch (e) {} }
    try { document.dispatchEvent(new CustomEvent('gms:theme', { detail: { theme: id } })); } catch (e) {}
    return id;
  };

  GMS.printSheet = function (html, docTitle) {
    var sheet = document.getElementById('printSheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'printSheet';
      document.body.appendChild(sheet);
    }
    sheet.innerHTML = html;
    if (GMS.enhanceNumbers) { try { GMS.enhanceNumbers(sheet); } catch (e) {} }
    var prevTitle = document.title;
    if (docTitle) document.title = docTitle;
    document.body.classList.add('printing');
    setTimeout(function () { window.print(); }, 80);
    window.addEventListener('afterprint', function handler() {
      document.body.classList.remove('printing');
      document.title = prevTitle;
      window.removeEventListener('afterprint', handler);
    });
  };

  /* ---------- 数字：K / W / M 自动转换 + 位数分级加粗 ---------- */
  /* 向下截断到 1 位小数，避免 9999→10K、999999→100W 这类进位误读 */
  function trimNum(v) {
    return (Math.trunc(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
  }

  function levelOf(numVal) {
    var digits = String(Math.floor(Math.abs(numVal))).length;
    return digits <= 2 ? 1 : digits === 3 ? 2 : digits === 4 ? 3 : digits <= 6 ? 4 : 5;
  }

  GMS.formatNumber = function (value) {
    var n = Number(value);
    if (!isFinite(n)) return { text: String(value), level: 1 };
    var abs = Math.abs(n);
    var text;
    if (abs >= 1e9) text = trimNum(n / 1e9) + 'G';
    else if (abs >= 1e6) text = trimNum(n / 1e6) + 'M';
    else if (abs >= 1e4) text = trimNum(n / 1e4) + 'W';
    else if (abs >= 1e3) text = trimNum(n / 1e3) + 'K';
    else text = String(n);
    return { text: text, level: levelOf(n) };
  };

  /* 手机号 / 电话号整体保留，避免被数字转换拆包或改写 */
  var NUM_RE = /(1[3-9]\d{9}|\d{3,4}-\d{7,8}|\d{3,4}-\d{3,4}-\d{4})|(\d{4})-(\d{1,2})(?:-(\d{1,2}))?|(\d[\d,]*(?:\.\d+)?)(\s*%)?/g;

  function transformTextNode(node) {
    var text = node.nodeValue;
    var frag = document.createDocumentFragment();
    var last = 0, m, changed = 0;
    NUM_RE.lastIndex = 0;
    while ((m = NUM_RE.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var isPhone = m[1] !== undefined;
      var isDate = m[2] !== undefined;
      var rawNum = isPhone ? m[1] : (isDate ? m[0] : m[5]);
      var pct = !isDate && !isPhone && !!m[6];
      var numVal = Number(rawNum.replace(/,/g, ''));
      var level = isFinite(numVal) ? levelOf(numVal) : 1;
      var outText = rawNum;
      var isYear = !isDate && !isPhone && !pct && String(Math.floor(numVal)).length === 4 && numVal >= 1900 && numVal <= 2100;
      if (!isDate && !isPhone && !pct && !isYear && isFinite(numVal) && Math.abs(numVal) >= 1000) {
        outText = GMS.formatNumber(numVal).text;
      }
      var span = document.createElement('span');
      span.className = 'num num-lv' + level;
      span.setAttribute('data-raw', rawNum);
      span.textContent = outText + (pct ? m[6] : '');
      frag.appendChild(span);
      last = m.index + m[0].length;
      changed++;
    }
    if (!changed) return 0;
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
    return changed;
  }

  GMS.enhanceNumbers = function (root) {
    if (!root || !document.createTreeWalker) return 0;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !/\d/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        while (p && p !== root) {
          if (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return NodeFilter.FILTER_REJECT;
          if (p.classList && (p.classList.contains('num') || p.classList.contains('no-num'))) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var count = 0;
    nodes.forEach(function (n) { count += transformTextNode(n); });
    return count;
  };

  /* ---------- 整体导出：封面 + 个人简历 + 作品集（STAR） ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function safeFileName(s) {
    return String(s == null ? '' : s)
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .replace(/\.{2,}/g, '_').replace(/^\.+/, '').trim().slice(0, 80) || '作品集';
  }

  GMS.buildExportAllHTML = async function (opts) {
    opts = opts || {};
    var profile = (await GMS.getProfile()) || GMS.emptyProfile();
    var cases = await GMS.getCases();
    var blobs = await GMS.getBlobs();
    var name = profile.name || '未命名';
    var contacts = [profile.contact.email, profile.contact.phone, profile.contact.wechat, profile.contact.website].filter(Boolean);
    var addr = [profile.address.city, profile.address.detail].filter(Boolean).join(' · ');
    var meta = [];
    if (profile.direction) meta.push('方向：' + profile.direction);
    meta = meta.concat(contacts);
    if (addr) meta.push('地址：' + addr);
    var list = cases.filter(function (c) { return c.title || c.s || c.t || c.a || c.r; });
    var coverStyle = opts.coverStyle || (await GMS.getSetting('coverStyle', 'minimal'));
    var html = '';

    if (opts.cover) {
      html += GMS.buildCoverHTML({
        coverStyle: coverStyle,
        kicker: 'PORTFOLIO · ' + new Date().getFullYear(),
        title: name,
        alias: profile.alias || '',
        line: profile.headline || '',
        meta: meta,
        stats: [
          { value: list.length, label: 'STAR 案例' },
          { value: (profile.skills || []).length, label: '技能标签' },
          { value: (profile.experiences || []).length, label: '经历条目' }
        ]
      });
    }

    if (opts.resume) {
      var style = opts.resumeStyle || profile.resumeStyle || 'classic';
      html += '<section class="ps-resume-wrap">' + GMS.buildResumeHTML(profile, blobs, style) + '</section>';
    }

    if (opts.stars) {
      html += '<section class="ps-page"><div class="ps-deco" aria-hidden="true"></div>' +
        '<header class="ps-band"><span class="ps-band-no">02</span><span class="ps-band-name">PORTFOLIO · STAR 案例</span><span class="ps-band-brand">GitMeSomeIdea</span></header>';
      if (!list.length) html += '<div class="ps-empty">暂无 STAR 案例</div>';
      list.forEach(function (c) {
        var date = GMS.fmtRange(c.start, c.end);
        html += '<div class="ps-case"><div class="ps-case-head"><h3>' + esc(c.title) + '</h3><span class="ps-date">' + esc(date) + '</span></div>' +
          '<div class="ps-badges"><span class="ps-badge ps-badge-accent">成效自评 0' + c.rating + ' · ' + esc(GMS.ratingLabel(c.rating)) + '</span>' +
          (c.tags || []).map(function (t) { return '<span class="ps-badge">' + esc(t) + '</span>'; }).join('') + '</div>';
        [['S', c.s], ['T', c.t], ['A', c.a], ['R', c.r]].forEach(function (row) {
          if (!row[1]) return;
          html += '<div class="ps-row"><div class="ps-k">' + row[0] + '</div><div>' + esc(row[1]) + '</div></div>';
        });
        var imgs = (c.images || []).filter(function (k) { return blobs[k]; });
        if (imgs.length) {
          html += '<div class="ps-imgs">' + imgs.map(function (k) { return '<img src="' + esc(blobs[k]) + '" alt="凭证图">'; }).join('') + '</div>';
        }
        html += '</div>';
      });
      html += '<footer class="ps-foot"><span>' + esc(name) + ' · STAR 案例集</span><span>GitMeSomeIdea</span></footer></section>';
    }
    return html;
  };

  function ensureExportUI() {
    if (document.getElementById('exportAllVeil')) return;
    var veil = document.createElement('div');
    veil.className = 'veil';
    veil.id = 'exportAllVeil';
    var coverOpts = (GMS.COVER_STYLES || []).map(function (x) {
      return '<option value="' + x.id + '">' + x.name + '</option>';
    }).join('');
    var resumeOpts = (GMS.RESUME_STYLES || []).map(function (x) {
      return '<option value="' + x.id + '">' + x.name + '</option>';
    }).join('');
    veil.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="exportAllTitle">' +
      '<h3 id="exportAllTitle">整体导出 PDF</h3>' +
      '<p>勾选要包含的版面，生成后可另存为 PDF。</p>' +
      '<label class="print-opt" style="display:flex;margin-top:8px;"><input type="checkbox" id="exCover" checked> 封面</label>' +
      '<div class="ex-row"><label for="exCoverStyle">封面样式</label><select id="exCoverStyle">' + coverOpts + '</select></div>' +
      '<label class="print-opt" style="display:flex;margin-top:10px;"><input type="checkbox" id="exResume" checked> 个人简历</label>' +
      '<div class="ex-row"><label for="exResumeStyle">简历版式</label><select id="exResumeStyle">' + resumeOpts + '</select></div>' +
      '<label class="print-opt" style="display:flex;margin-top:10px;"><input type="checkbox" id="exStars" checked> 作品集（STAR 案例）</label>' +
      '<p style="margin-top:14px;font-size:12px;color:var(--ink-soft);line-height:1.7">打印窗口中目标打印机选「另存为 PDF」，建议勾选「背景图形」并取消「页眉和页脚」。数字会自动加粗并按 K / W / M 转换。</p>' +
      '<div class="modal-footer"><button type="button" class="btn btn-sm" id="exAllCancel">取消</button>' +
      '<button type="button" class="btn btn-sm btn-primary" id="exAllGo">生成并打印</button></div></div>';
    document.body.appendChild(veil);
    var close = function () { veil.classList.remove('open'); };
    document.getElementById('exAllCancel').addEventListener('click', close);
    veil.addEventListener('click', function (e) { if (e.target === veil) close(); });
    document.getElementById('exAllGo').addEventListener('click', async function () {
      var opts = {
        cover: document.getElementById('exCover').checked,
        resume: document.getElementById('exResume').checked,
        stars: document.getElementById('exStars').checked,
        coverStyle: document.getElementById('exCoverStyle').value,
        resumeStyle: document.getElementById('exResumeStyle').value
      };
      if (!opts.cover && !opts.resume && !opts.stars) { GMS.toast('请至少勾选一个版面'); return; }
      close();
      try {
        // 仅在确认导出时持久化版式选择，点「取消」不改变原有设置
        try {
          await GMS.setSetting('coverStyle', opts.coverStyle);
          var p = await GMS.getProfile();
          if (p && p.resumeStyle !== opts.resumeStyle) {
            p.resumeStyle = opts.resumeStyle;
            await GMS.saveProfile(p);
          }
        } catch (e) {}
        var html = await GMS.buildExportAllHTML(opts);
        var profile = await GMS.getProfile();
        GMS.printSheet(html, safeFileName((profile && profile.name) || '作品集') + '-作品集-' + GMS.todayStr());
        GMS.toast('已打开打印面板：选「另存为 PDF」，勾选「背景图形」，取消「页眉和页脚」');
      } catch (e) { GMS.toast('导出失败：' + e.message); }
    });
  }

  GMS.openExportAll = async function () {
    ensureExportUI();
    try {
      var coverStyle = await GMS.getSetting('coverStyle', 'minimal');
      var profile = await GMS.getProfile();
      document.getElementById('exCoverStyle').value = coverStyle;
      document.getElementById('exResumeStyle').value = (profile && profile.resumeStyle) || 'classic';
    } catch (e) {}
    document.getElementById('exportAllVeil').classList.add('open');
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
    document.querySelectorAll('details.data-menu [data-action]').forEach(function (item) {
      item.addEventListener('click', function () {
        var d = item.closest('details'); if (d) setTimeout(function () { d.open = false; }, 0);
      });
    });
    document.querySelectorAll('[data-theme-pick]').forEach(function (card) {
      card.addEventListener('click', async function () {
        var id = card.getAttribute('data-theme-pick');
        await GMS.applyTheme(id);
        var t = GMS.THEMES.find(function (x) { return x.id === id; });
        GMS.toast('已切换至「' + (t ? t.name : id) + '」模板，全站同步生效');
      });
    });

    document.querySelectorAll('[data-action="export-all"]').forEach(function (btn) {
      btn.addEventListener('click', function () { GMS.openExportAll(); });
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
          GMS.download('GitMeSomeIdea-data-' + GMS.todayStr() + '.json', JSON.stringify(data, null, 2));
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
        GMS.toast('本地存储不可用：' + e.message + '（仅可浏览，无法保存数据）');
        ensureUI();
        bindCommon();
        try { callback && callback(); } catch (err) {}
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else { start(); }
  };
})(window.GMS);
