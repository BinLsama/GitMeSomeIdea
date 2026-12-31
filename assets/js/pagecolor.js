/* GitMeSomeIdea · 极简提案（mono）页面颜色
 * 思路：选主色 A、辅色 B → HSL 插值生成色阶与升降调 → 注入 CSS 变量 → 页面与打印 PDF 共用同一套变量。
 * 仅在 data-theme="mono" 时生效；切换到其它主题自动清除。 */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  GMS.PAGE_COLOR_PRESETS = [
    { id: 'default', name: '灰橄榄（默认）', a: '#606358', b: '#8B8F7C' },
    { id: 'ink', name: '墨绿与米', a: '#2F4A3C', b: '#C9B79C' },
    { id: 'clay', name: '陶土与沙', a: '#A4573B', b: '#D9C3A9' },
    { id: 'slate', name: '石板蓝', a: '#3F5A73', b: '#B9C4CC' },
    { id: 'plum', name: '梅紫与灰', a: '#5C4A63', b: '#C8BFCB' },
    { id: 'gold', name: '墨金', a: '#4A4336', b: '#C9A94E' }
  ];

  var SETTING_KEY = 'monoColors';
  var INJECTED = [
    '--pc-0', '--pc-1', '--pc-2', '--pc-3', '--pc-4', '--pc-5', '--pc-6',
    '--pc-mid', '--tone-down', '--tone-up',
    '--bg', '--surface', '--surface-alt', '--line', '--ink', '--ink-soft',
    '--accent', '--accent-ink', '--accent-2', '--hero-bg', '--hero-ink',
    '--hero-em', '--accent-text', '--hero-btn-bg', '--hero-btn-ink'
  ];

  /* ---------- 颜色计算（HSL，兼容性最好） ---------- */
  function hexToHsl(hex){
    var r = parseInt(hex.slice(1, 3), 16) / 255;
    var g = parseInt(hex.slice(3, 5), 16) / 255;
    var b = parseInt(hex.slice(5, 7), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4; break;
      }
      h *= 60;
    }
    return { h: h, s: s * 100, l: l * 100 };
  }

  function hslToHex(h, s, l){
    s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h % 360) / 60) % 2 - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;
    var hh = ((h % 360) + 360) % 360;
    if (hh < 60) { r = c; g = x; }
    else if (hh < 120) { r = x; g = c; }
    else if (hh < 180) { g = c; b = x; }
    else if (hh < 240) { g = x; b = c; }
    else if (hh < 300) { r = x; b = c; }
    else { r = c; b = x; }
    var toHex = function (v) { return Math.round((v + m) * 255).toString(16).padStart(2, '0'); };
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function mixHsl(a, b, t){
    return { h: a.h + (b.h - a.h) * t, s: a.s + (b.s - a.s) * t, l: a.l + (b.l - a.l) * t };
  }

  function clamp(v, min, max){ return Math.min(max === undefined ? 100 : max, Math.max(min === undefined ? 0 : min, v)); }

  function relLuminance(hex){
    var f = function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var r = f(parseInt(hex.slice(1, 3), 16) / 255);
    var g = f(parseInt(hex.slice(3, 5), 16) / 255);
    var b = f(parseInt(hex.slice(5, 7), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /* WCAG 对比度：用于选择文字色与做最小值兜底 */
  function contrastRatio(a, b){
    var la = relLuminance(a), lb = relLuminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  function inkOn(bg){
    var dark = '#22201c', light = '#fdfcf8';
    return contrastRatio(dark, bg) >= contrastRatio(light, bg) ? dark : light;
  }
  /* 保证 fg 对 bg 的对比度不低于 min：bg 深则提亮，bg 浅则压暗 */
  function ensureContrast(fg, bg, min){
    if (contrastRatio(fg, bg) >= min) return fg;
    var c = hexToHsl(fg);
    var dark = relLuminance(bg) < 0.4;
    var out = fg, guard = 0;
    while (contrastRatio(out, bg) < min && guard++ < 60) {
      c.l = clamp(dark ? c.l + 1.5 : c.l - 1.5);
      out = hslToHex(c.h, c.s, c.l);
    }
    return out;
  }

  function derive(colors){
    var a = hexToHsl(colors.a), b = hexToHsl(colors.b);
    var scale = [];
    for (var i = 0; i < 7; i++) {
      var c = mixHsl(a, b, i / 6);
      scale.push(hslToHex(c.h, c.s, c.l));
    }
    var mid = mixHsl(a, b, 0.5);
    var out = {
      scale: scale,
      mid: hslToHex(mid.h, mid.s, mid.l),
      toneDown: hslToHex(mid.h - 0.5, mid.s, clamp(mid.l - 5)),
      toneUp: hslToHex(mid.h + 0.5, mid.s, clamp(mid.l + 5)),
      bg: hslToHex(mid.h, clamp(mid.s * 0.3, 3, 16), 93),
      surface: hslToHex(mid.h, clamp(mid.s * 0.25, 2, 12), 97),
      surfaceAlt: hslToHex(mid.h, clamp(mid.s * 0.3, 3, 16), 89),
      line: hslToHex(mid.h, clamp(mid.s * 0.3, 4, 18), 80),
      ink: hslToHex(mid.h, clamp(mid.s * 0.5, 6, 26), 19),
      inkSoft: hslToHex(mid.h, clamp(mid.s * 0.3, 4, 18), 42),
      accent: hslToHex(a.h, clamp(a.s, 20, 62), clamp(a.l, 28, 42)),
      accent2: hslToHex(b.h, clamp(b.s, 15, 55), clamp(b.l, 40, 62)),
      heroBg: hslToHex(mid.h, clamp(mid.s * 0.8, 12, 40), 33)
    };
    out.accentInk = inkOn(out.accent);
    out.heroInk = inkOn(out.heroBg);
    /* 页面颜色模式下也保证关键配色对满足可读性下限 */
    out.accentText = ensureContrast(out.accent, out.bg, 4.5);
    out.heroEm = ensureContrast(hslToHex(b.h, clamp(b.s, 18, 50), 84), out.heroBg, 5);
    out.heroBtnBg = out.surface;
    out.heroBtnInk = ensureContrast(out.ink, out.surface, 7);
    return out;
  }

  /* ---------- 注入 / 清除 ---------- */
  GMS.applyPageColors = function (colors){
    if (!colors || !/^#[0-9a-f]{6}$/i.test(colors.a || '') || !/^#[0-9a-f]{6}$/i.test(colors.b || '')) return null;
    var d = derive(colors);
    var root = document.documentElement;
    var set = function (k, v) { root.style.setProperty(k, v); };
    d.scale.forEach(function (c, i) { set('--pc-' + i, c); });
    set('--pc-mid', d.mid);
    set('--tone-down', d.toneDown);
    set('--tone-up', d.toneUp);
    set('--bg', d.bg);
    set('--surface', d.surface);
    set('--surface-alt', d.surfaceAlt);
    set('--line', d.line);
    set('--ink', d.ink);
    set('--ink-soft', d.inkSoft);
    set('--accent', d.accent);
    set('--accent-ink', d.accentInk);
    set('--accent-2', d.accent2);
    set('--hero-bg', d.heroBg);
    set('--hero-ink', d.heroInk);
    set('--hero-em', d.heroEm);
    set('--accent-text', d.accentText);
    set('--hero-btn-bg', d.heroBtnBg);
    set('--hero-btn-ink', d.heroBtnInk);
    return d;
  };

  GMS.clearPageColors = function (){
    var root = document.documentElement;
    INJECTED.forEach(function (k) { root.style.removeProperty(k); });
  };

  /* 按当前主题同步：仅 mono 生效 */
  GMS.syncPageColors = async function (theme){
    var id = theme || document.documentElement.getAttribute('data-theme') || 'grid';
    var colors = null;
    try { colors = await GMS.getSetting(SETTING_KEY, null); } catch (e) { colors = null; }
    if (id === 'mono' && colors && colors.a && colors.b) {
      GMS.applyPageColors(colors);
      return colors;
    }
    GMS.clearPageColors();
    return null;
  };

  /* ---------- 设置面板（首页模板区） ---------- */
  GMS.initPageColorPanel = function (panel){
    if (!panel) return;
    var presetsEl = panel.querySelector('#pcPresets');
    var inputA = panel.querySelector('#pcA');
    var inputB = panel.querySelector('#pcB');
    var resetBtn = panel.querySelector('#pcReset');
    var scaleEl = panel.querySelector('#pcScale');
    var hintEl = panel.querySelector('#pcHint');
    var DEFAULT = GMS.PAGE_COLOR_PRESETS[0];

    function renderScale(d){
      if (!scaleEl) return;
      if (!d) { scaleEl.innerHTML = ''; return; }
      var list = d.scale.concat([d.toneDown, d.toneUp]);
      scaleEl.innerHTML = list.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('');
    }

    function markActive(colors){
      if (!presetsEl) return;
      presetsEl.querySelectorAll('.pc-preset').forEach(function (btn) {
        var p = GMS.PAGE_COLOR_PRESETS.find(function (x) { return x.id === btn.dataset.preset; });
        var on = !!colors && !!p && p.a.toLowerCase() === colors.a.toLowerCase() && p.b.toLowerCase() === colors.b.toLowerCase();
        btn.classList.toggle('active', on);
      });
    }

    function refreshState(){
      var theme = document.documentElement.getAttribute('data-theme');
      panel.hidden = theme !== 'mono';
      if (hintEl) {
        hintEl.textContent = '可选：为主色 A 与辅色 B 选色，自动生成整页配色；导出 PDF 时颜色同步（打印时请勾选「背景图形」）。';
      }
    }

    async function apply(colors, message){
      try { await GMS.setSetting(SETTING_KEY, colors); } catch (e) {}
      var theme = document.documentElement.getAttribute('data-theme');
      var applied = null;
      if (colors && theme === 'mono') applied = GMS.applyPageColors(colors);
      else GMS.clearPageColors();
      if (inputA && colors) inputA.value = colors.a;
      if (inputB && colors) inputB.value = colors.b;
      markActive(colors);
      renderScale(applied);
      refreshState();
      if (message && GMS.toast) GMS.toast(message);
    }

    if (presetsEl) {
      presetsEl.innerHTML = GMS.PAGE_COLOR_PRESETS.map(function (p) {
        return '<button type="button" class="pc-preset" data-preset="' + p.id + '">' +
          '<span class="pc-swatches"><i style="background:' + p.a + '"></i><i style="background:' + p.b + '"></i></span>' +
          '<span>' + p.name + '</span></button>';
      }).join('');
      presetsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.pc-preset');
        if (!btn || btn.disabled) return;
        var p = GMS.PAGE_COLOR_PRESETS.find(function (x) { return x.id === btn.dataset.preset; });
        if (p) apply({ a: p.a, b: p.b }, '已应用「' + p.name + '」页面颜色');
      });
    }
    if (inputA) inputA.addEventListener('input', function () { apply({ a: inputA.value, b: inputB.value }); });
    if (inputB) inputB.addEventListener('input', function () { apply({ a: inputA.value, b: inputB.value }); });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      apply(null, '已恢复极简提案默认配色');
      if (inputA) inputA.value = DEFAULT.a;
      if (inputB) inputB.value = DEFAULT.b;
      renderScale(null);
    });

    GMS.getSetting(SETTING_KEY, null).then(function (colors){
      if (colors && colors.a && colors.b) {
        if (inputA) inputA.value = colors.a;
        if (inputB) inputB.value = colors.b;
      } else {
        if (inputA) inputA.value = DEFAULT.a;
        if (inputB) inputB.value = DEFAULT.b;
      }
      markActive(colors);
      var theme = document.documentElement.getAttribute('data-theme');
      if (theme === 'mono' && colors) renderScale(GMS.applyPageColors(colors));
      else { GMS.clearPageColors(); renderScale(null); }
      refreshState();
    }).catch(function () { refreshState(); });

    GMS.refreshPageColorPanel = refreshState;
  };
})(window.GMS);
