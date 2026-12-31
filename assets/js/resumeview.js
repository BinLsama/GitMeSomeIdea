/* GitMeSomeIdea · 简历版式（经典简报 / 杂志简报 / 衬线简报）与封面版式（简约 / 杂志 / 活力）生成 */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  function esc(s) { return GMS.esc ? GMS.esc(s) : String(s == null ? '' : s); }

  GMS.RESUME_STYLES = [
    { id: 'classic', name: '经典简报', desc: '侧栏信息 + 主栏经历，结构清晰' },
    { id: 'magazine', name: '杂志简报', desc: '大标题 + 导语 + 双栏叙事' },
    { id: 'serif', name: '衬线简报', desc: '衬线居中标题 + 留白，偏正式' }
  ];

  GMS.COVER_STYLES = [
    { id: 'minimal', name: '简约留白', desc: '从简约大方出发，细线留白' },
    { id: 'editorial', name: '杂志编辑', desc: '色块分栏 + 大标题，有编辑感' },
    { id: 'vivid', name: '活力色块', desc: '撞色斜带 + 徽章，眼前一亮' }
  ];

  function resumeStyleOf(id) {
    return (id === 'magazine' || id === 'serif') ? id : 'classic';
  }

  GMS.resumeStyleName = function (id) {
    var found = GMS.RESUME_STYLES.find(function (x) { return x.id === resumeStyleOf(id); });
    return found ? found.name : '经典简报';
  };

  GMS.coverStyleName = function (id) {
    var found = GMS.COVER_STYLES.find(function (x) { return x.id === id; });
    return found ? found.name : '简约留白';
  };

  function contactItems(p) {
    var c = p.contact || {};
    var items = [];
    if (c.email) items.push({ k: '邮箱', v: c.email });
    if (c.phone) items.push({ k: '电话', v: c.phone });
    if (c.wechat) items.push({ k: '微信', v: c.wechat });
    if (c.website) items.push({ k: '主页', v: c.website });
    var addr = [p.address && p.address.city, p.address && p.address.detail].filter(Boolean).join(' · ');
    if (addr) items.push({ k: '地址', v: addr });
    return items;
  }

  function expHtml(p, opts) {
    opts = opts || {};
    var list = p.experiences || [];
    if (!list.length) return '<p class="rv-empty">暂未添加经历条目</p>';
    return list.map(function (x) {
      var date = GMS.fmtRange(x.start, x.end);
      var org = [x.org, x.role].filter(Boolean).join(' · ');
      return '<div class="rv-exp">' +
        '<div class="rv-exp-top"><span class="rv-exp-org">' + esc(org || '未填写组织 / 职位') + '</span>' +
        (date ? '<span class="rv-exp-date">' + esc(date) + '</span>' : '') + '</div>' +
        (x.summary ? '<p class="rv-exp-sum">' + esc(x.summary) + '</p>' : '') +
        '</div>';
    }).join('');
  }

  function eduHtml(p) {
    var e = p.education || {};
    if (!e.school && !e.major && !e.period) return '<p class="rv-empty">暂未填写教育背景</p>';
    return '<div class="rv-exp rv-edu"><div class="rv-exp-top"><span class="rv-exp-org">' +
      esc([e.school, e.major].filter(Boolean).join(' · ') || '教育背景') + '</span>' +
      (e.period ? '<span class="rv-exp-date">' + esc(e.period) + '</span>' : '') + '</div></div>';
  }

  function skillsHtml(p) {
    if (!p.skills || !p.skills.length) return '<p class="rv-empty">暂未添加技能标签</p>';
    return '<div class="rv-tags">' + p.skills.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
  }

  function photosHtml(photos, title) {
    if (!photos.length) return '';
    return '<div class="rv-photos-wrap"><h4 class="rv-sub-h">' + esc(title || '工作 / 现场照片') + '</h4>' +
      '<div class="rv-photos">' + photos.map(function (src, i) {
        return '<figure><img src="' + esc(src) + '" alt="工作照片 ' + (i + 1) + '"></figure>';
      }).join('') + '</div></div>';
  }

  function avatarHtml(p, blobs, cls) {
    var src = p.avatar && blobs ? blobs[p.avatar] : '';
    var initial = (p.name || '作').trim().charAt(0) || '作';
    if (src) return '<figure class="' + (cls || 'rv-avatar') + '"><img src="' + esc(src) + '" alt="证件照"></figure>';
    return '<figure class="' + (cls || 'rv-avatar') + ' rv-avatar-empty" aria-hidden="true"><span>' + esc(initial) + '</span></figure>';
  }

  /* 生成简历正文（桌面预览与打印共用同一套 DOM 与 CSS 变量） */
  GMS.buildResumeHTML = function (profile, blobs, styleId) {
    var p = GMS.normalizeProfile ? GMS.normalizeProfile(profile || {}) : (profile || {});
    blobs = blobs || {};
    var style = resumeStyleOf(styleId || p.resumeStyle);
    var c = p.contact || {};
    var contacts = contactItems(p);
    var photos = (p.photos || []).map(function (k) { return blobs[k]; }).filter(Boolean);
    var headline = p.headline || '';
    var direction = p.direction || '';
    var aliasLine = [p.alias, direction].filter(Boolean).join(' ・ ');
    var year = new Date().getFullYear();

    if (style === 'magazine') {
      var leadPhoto = (p.avatar && blobs[p.avatar]) || photos[0] || '';
      var restPhotos = photos.slice(leadPhoto && photos[0] === leadPhoto ? 1 : 0);
      return '<div class="rv rv-mag">' +
        '<div class="rv-mag-top"><span>CURRICULUM VITAE</span><span>PERSONAL PROFILE · ' + year + '</span></div>' +
        '<h1 class="rv-mag-title">' + esc(p.name || '待填写称呼') + '</h1>' +
        '<div class="rv-mag-sub">' +
          (p.alias ? '<span class="rv-mag-alias">' + esc(p.alias) + '</span>' : '') +
          (direction ? '<span class="rv-mag-dir">' + esc(direction) + '</span>' : '') +
        '</div>' +
        (headline ? '<div class="rv-mag-deck">' + esc(headline) + '</div>' : '') +
        '<div class="rv-mag-lead">' +
          (leadPhoto ? '<figure class="rv-mag-photo"><img src="' + esc(leadPhoto) + '" alt="个人照片"></figure>' : '') +
          '<div class="rv-mag-leadtext">' +
            '<p class="rv-kicker">CONTACT</p>' +
            '<ul class="rv-contact-list no-num">' + contacts.map(function (it) {
              return '<li><span>' + esc(it.k) + '</span><b>' + esc(it.v) + '</b></li>';
            }).join('') + '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="rv-mag-cols">' +
          '<section class="rv-sec"><h4>个人经历</h4>' + expHtml(p) + '</section>' +
          '<section class="rv-sec"><h4>教育背景</h4>' + eduHtml(p) + '</section>' +
          '<section class="rv-sec"><h4>个人技能</h4>' + skillsHtml(p) + '</section>' +
          photosHtml(restPhotos.length || !leadPhoto ? restPhotos : photos, '工作 / 现场照片') +
        '</div>' +
        '</div>';
    }

    if (style === 'serif') {
      return '<div class="rv rv-serif">' +
        '<header class="rv-ser-head">' +
          '<div class="rv-ser-rule"></div>' +
          '<div class="rv-kicker">CURRICULUM VITAE · ' + year + '</div>' +
          '<h1 class="rv-ser-name">' + esc(p.name || '待填写称呼') + '</h1>' +
          (aliasLine ? '<div class="rv-ser-alias">' + esc(aliasLine) + '</div>' : '') +
          (contacts.length ? '<div class="rv-ser-contact no-num">' + contacts.map(function (it) { return '<span>' + esc(it.v) + '</span>'; }).join('<i>·</i>') + '</div>' : '') +
          '<div class="rv-ser-rule thin"></div>' +
        '</header>' +
        '<div class="rv-ser-body">' +
          avatarHtml(p, blobs, 'rv-ser-photo') +
          (headline ? '<p class="rv-lead">' + esc(headline) + '</p>' : '') +
          '<section class="rv-sec"><h4><em>01</em>个人经历</h4>' + expHtml(p) + '</section>' +
          '<div class="rv-ser-two">' +
            '<section class="rv-sec"><h4><em>02</em>教育背景</h4>' + eduHtml(p) + '</section>' +
            '<section class="rv-sec"><h4><em>03</em>个人技能</h4>' + skillsHtml(p) + '</section>' +
          '</div>' +
          photosHtml(photos) +
        '</div>' +
        '</div>';
    }

    /* classic 经典简报：左栏证件照 / 联系方式 / 技能 / 教育，右栏经历 */
    return '<div class="rv rv-classic">' +
      '<aside class="rv-side">' +
        avatarHtml(p, blobs, 'rv-avatar') +
        (p.alias ? '<div class="rv-side-alias">' + esc(p.alias) + '</div>' : '') +
        '<div class="rv-side-block"><h5>联系方式</h5>' +
          (contacts.length
            ? '<ul class="rv-contact-list no-num">' + contacts.map(function (it) {
                return '<li><span>' + esc(it.k) + '</span><b>' + esc(it.v) + '</b></li>';
              }).join('') + '</ul>'
            : '<p class="rv-empty">暂未填写</p>') +
        '</div>' +
        '<div class="rv-side-block"><h5>个人技能</h5>' + skillsHtml(p) + '</div>' +
        '<div class="rv-side-block"><h5>教育背景</h5>' + eduHtml(p) + '</div>' +
      '</aside>' +
      '<main class="rv-main">' +
        '<div class="rv-kicker">CURRICULUM VITAE · PERSONAL PROFILE</div>' +
        '<h1 class="rv-name">' + esc(p.name || '待填写称呼') + '</h1>' +
        (direction ? '<div class="rv-direction">' + esc(direction) + '</div>' : '') +
        (headline ? '<div class="rv-headline">' + esc(headline) + '</div>' : '') +
        '<section class="rv-sec"><h4>个人经历</h4>' + expHtml(p) + '</section>' +
        photosHtml(photos) +
      '</main>' +
      '</div>';
  };

  /* 封面：3 种样式，从简约大方到眼前一亮 */
  GMS.buildCoverHTML = function (opts) {
    opts = opts || {};
    var style = opts.coverStyle === 'editorial' || opts.coverStyle === 'vivid' ? opts.coverStyle : 'minimal';
    var year = new Date().getFullYear();
    var kicker = opts.kicker || ('PORTFOLIO · ' + year);
    var title = opts.title || '未命名';
    var alias = opts.alias || '';
    var line = opts.line || '';
    var meta = (opts.meta || []).filter(Boolean);
    var stats = (opts.stats || []).filter(function (s) { return s && s.value !== undefined; });
    var foot = opts.foot || 'GITMESOMEIDEA · GENERATED LOCALLY';
    var metaHtml = meta.length ? '<div class="ps-cover-meta no-num">' + meta.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div>' : '';
    var statsHtml = stats.length ? '<div class="ps-cover-stats">' + stats.map(function (s) {
      return '<div class="ps-stat"><b>' + esc(s.value) + '</b><span>' + esc(s.label) + '</span></div>';
    }).join('') + '</div>' : '';
    var aliasHtml = alias ? '<div class="ps-cover-alias">' + esc(alias) + '</div>' : '';
    var lineHtml = line ? '<div class="ps-cover-line">' + esc(line) + '</div>' : '';

    if (style === 'editorial') {
      var initial = (String(title).trim().charAt(0) || 'P');
      return '<div class="ps-cover cov-editorial">' +
        '<div class="cov-ed-panel">' +
          '<div class="cov-ed-kicker">' + esc(kicker) + '</div>' +
          '<div class="cov-ed-year">' + year + '</div>' +
          '<div class="cov-ed-mark">' + esc(initial) + '</div>' +
        '</div>' +
        '<div class="cov-ed-body">' +
          '<h1 class="ps-cover-title">' + esc(title) + '</h1>' + aliasHtml + lineHtml + metaHtml + statsHtml +
          '<div class="ps-cover-foot">' + esc(foot) + '</div>' +
        '</div>' +
        '</div>';
    }

    if (style === 'vivid') {
      return '<div class="ps-cover cov-vivid">' +
        '<div class="cov-vv-band"></div>' +
        '<div class="cov-vv-dot"></div>' +
        '<div class="cov-vv-inner">' +
          '<div class="cov-vv-badge">' + esc(kicker) + '</div>' +
          '<h1 class="ps-cover-title">' + esc(title) + '</h1>' + aliasHtml + lineHtml + metaHtml + statsHtml +
          '<div class="ps-cover-foot">' + esc(foot) + '</div>' +
        '</div>' +
        '</div>';
    }

    return '<div class="ps-cover cov-minimal">' +
      '<div class="ps-cover-kicker">' + esc(kicker) + '</div>' +
      '<h1 class="ps-cover-title">' + esc(title) + '</h1>' + aliasHtml + lineHtml + metaHtml + statsHtml +
      '<div class="ps-cover-foot">' + esc(foot) + '</div>' +
      '</div>';
  };
})(window.GMS);
