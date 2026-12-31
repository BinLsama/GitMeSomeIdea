/* GitMeSomeIdea · 数据契约、模板定义与脱敏示例 */
window.GMS = window.GMS || {};

(function (GMS) {
  'use strict';

  GMS.SCHEMA_VERSION = 1;
  GMS.DB_NAME = 'gitmesomeidea';
  GMS.IMAGE_LIMIT = 10;
  GMS.IMAGE_MAX_BYTES = 5 * 1024 * 1024;
  GMS.IMAGE_TOTAL_BYTES = 3 * 1024 * 1024;
  GMS.PDF_MAX_BYTES = 20 * 1024 * 1024;

  GMS.THEMES = [
    { id: 'grid', name: '秩序网格', desc: '产品 / 系统策划', track: 'product' },
    { id: 'editorial', name: '编辑画册', desc: '内容 / 品牌策划', track: 'content' },
    { id: 'pulse', name: '创意脉冲', desc: '游戏 / 创意策划', track: 'creative' },
    { id: 'sunrise', name: '柔和展陈', desc: '活动策划 / 策展', track: 'event' },
    { id: 'mono', name: '极简提案', desc: '实施顾问 / 交付', track: 'delivery' }
  ];

  GMS.RATING_LEVELS = [
    { value: 1, label: '探索尝试', desc: '1 档 · 首次尝试或仅完成前期调研，尚无明确交付结果' },
    { value: 2, label: '有产出', desc: '2 档 · 产出了方案、文档或原型，但未进入实际验证' },
    { value: 3, label: '达成目标', desc: '3 档 · 按计划完成目标，有可核对的结果记录' },
    { value: 4, label: '超预期', desc: '4 档 · 结果明显超出原定目标，且有可量化或可验证的证据' },
    { value: 5, label: '可复用方法论', desc: '5 档 · 沉淀为可交接的流程 / 模板，并被他人或后续项目复用' }
  ];

  GMS.STAR_PLACEHOLDERS = {
    s: 'S · 情境：当时的背景是什么？时间、团队规模、资源约束、要解决的问题或痛点……',
    t: 'T · 任务：你被分到的具体目标是什么？有没有可衡量的指标、交付物或时间节点……',
    a: 'A · 行动：按顺序列出 2–4 个关键动作，写清「你」做了什么、怎么权衡、如何推进……',
    r: 'R · 结果：用数字或可验证事实表达：提升了多少、省了多少、谁认可了、后续如何变化……'
  };

  GMS.SAMPLE = {
    schemaVersion: 1,
    settings: { theme: 'grid' },
    profile: {
      name: '埃文斯李',
      alias: 'EvansLee',
      direction: '产品策划 / 活动策划',
      headline: '把复杂需求拆成可落地的步骤',
      contact: {
        email: 'evanslee@example.com',
        phone: '138-0000-0000',
        wechat: 'evans_example',
        website: 'https://github.com/EvansLee'
      },
      address: { city: '示例城市', detail: '示例区示例路 100 号' },
      avatar: '',
      photos: [],
      resumeStyle: 'classic',
      skills: [],
      experiences: [
        {
          id: 'exp-1', start: '2025-07', end: '2026-06',
          org: '示例科技 · 产品部', role: '产品策划实习生',
          summary: '参与校园活动管理小程序的调研与迭代，整理 12 条核心需求并输出原型与验收清单。'
        },
        {
          id: 'exp-2', start: '2024-09', end: '2025-06',
          org: '示例大学 · 学生活动中心', role: '活动策划负责人',
          summary: '统筹 3 场跨校活动，负责排期、预算与现场协调，单场参与约 200 人。'
        }
      ],
      education: { school: '示例大学', major: '信息管理与信息系统', period: '2022-09 ~ 2026-06' }
    },
    cases: [
      {
        id: 'case-1', title: '校园活动报名流程改版', start: '2025-10', end: '2025-12', rating: 4,
        tags: ['需求拆解', '转化漏斗'],
        s: '旧报名表需要一次填写 9 个字段，跨校学生经常中途放弃，现场核对名单也重复耗时。',
        t: '3 周内提升报名完成率，并让现场签到数据可以自动汇总。',
        a: '1. 抽取近两周 60 条报名记录，定位流失最严重的字段；2. 把表单压缩为 4 步并接入扫码填写；3. 与开发约定字段校验规则和导出模板。',
        r: '报名完成率由示例值 62% 提升到 81%，现场核对耗时由 25 分钟降到 8 分钟（示例数据，请替换为真实数字）。',
        images: []
      },
      {
        id: 'case-2', title: '跨校活动排期与风险预案', start: '2025-03', end: '2025-05', rating: 3,
        tags: ['项目统筹', '风险管理'],
        s: '三校联合活动依赖临时群沟通，节点不统一，场地与物资确认经常滞后。',
        t: '建立一套可复用的倒排期与风险清单，让多方按同一份计划推进。',
        a: '1. 按 T-30 到 T+1 拆出 7 个节点与交付物；2. 汇总常见突发情况并约定责任人；3. 每周固定一次 15 分钟对齐会。',
        r: '活动按原定日期落地，物资到位率与排班确认率在示例记录中达到 100%（示例数据）。',
        images: []
      },
      {
        id: 'case-3', title: '客户需求变更的范围管理', start: '2025-09', end: '2026-02', rating: 4,
        tags: ['工作项目', '范围管理', '需求优先级'],
        s: '示例客户在系统配置阶段持续提出新增字段与报表需求，单项改动不大，但累积后挤占一期上线窗口。',
        t: '在不延期的前提下保住一期核心范围，并给客户明确的取舍依据。',
        a: '1. 把新增需求逐条登记，标注工期影响与受阻节点；2. 整理「本期做 / 二期做」两套方案，附交付时间与风险说明；3. 组织双方负责人对齐并确认范围基线，后续变更走书面确认。',
        r: '一期按计划上线，核心项纳入本期、其余排入二期（示例数据，请替换为真实数字与结果）。',
        images: []
      },
      {
        id: 'case-4', title: '上线前数据核对与回滚预案', start: '2026-03', end: '2026-06', rating: 3,
        tags: ['工作项目', '数据核对', '上线风控'],
        s: '客户历史数据字段与系统模板不一致，存在重复与缺项，上线前发现口径对不上。',
        t: '在约定上线日前完成数据清洗与导入，确保账实一致且可回退。',
        a: '1. 抽取 20 条样本逐字段核对口径，形成映射规则；2. 分批导入并在每批后做总量与关键字段抽检；3. 保留原始备份并准备回滚步骤，约定异常触发条件。',
        r: '按约定日期完成切换，导入后抽检未发现阻断性问题（示例数据，请替换为真实数字）。',
        images: []
      }
    ]
  };

  GMS.uid = function (prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  };

  GMS.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  GMS.emptyProfile = function () {
    return {
      name: '', alias: '', direction: '', headline: '',
      contact: { email: '', phone: '', wechat: '', website: '' },
      address: { city: '', detail: '' },
      avatar: '', photos: [], resumeStyle: 'classic',
      skills: [], experiences: [], education: { school: '', major: '', period: '' }
    };
  };

  GMS.emptyCase = function () {
    return {
      id: GMS.uid('case'), title: '', start: '', end: '', rating: 3,
      tags: [], s: '', t: '', a: '', r: '', images: []
    };
  };

  GMS.normalizeProfile = function (raw) {
    var p = raw || {}, c = p.contact || {}, a = p.address || {}, e = p.education || {};
    return {
      name: String(p.name || ''),
      alias: String(p.alias || ''),
      direction: String(p.direction || ''),
      headline: String(p.headline || ''),
      contact: {
        email: String(c.email || ''), phone: String(c.phone || ''),
        wechat: String(c.wechat || ''), website: String(c.website || '')
      },
      address: { city: String(a.city || ''), detail: String(a.detail || '') },
      avatar: String(p.avatar || ''),
      photos: Array.isArray(p.photos) ? p.photos.map(String) : [],
      resumeStyle: (p.resumeStyle === 'magazine' || p.resumeStyle === 'serif') ? p.resumeStyle : 'classic',
      skills: Array.isArray(p.skills) ? p.skills.map(String) : [],
      experiences: Array.isArray(p.experiences) ? p.experiences.map(function (x) {
        x = x && typeof x === 'object' ? x : {};
        return {
          id: String(x.id || GMS.uid('exp')), start: String(x.start || ''), end: String(x.end || ''),
          org: String(x.org || ''), role: String(x.role || ''), summary: String(x.summary || '')
        };
      }) : [],
      education: { school: String(e.school || ''), major: String(e.major || ''), period: String(e.period || '') }
    };
  };

  GMS.normalizeCase = function (raw) {
    var x = raw && typeof raw === 'object' ? raw : {};
    var rating = typeof x.rating === 'boolean' ? NaN : Number(x.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) rating = 3;
    return {
      id: String(x.id || GMS.uid('case')),
      title: String(x.title || ''), start: String(x.start || ''), end: String(x.end || ''),
      rating: rating,
      tags: Array.isArray(x.tags) ? x.tags.map(String) : [],
      s: String(x.s || ''), t: String(x.t || ''), a: String(x.a || ''), r: String(x.r || ''),
      images: Array.isArray(x.images) ? x.images.map(String) : []
    };
  };

  GMS.validateProfile = function (p) {
    p = p || {};
    var c = p.contact || {};
    var errs = [];
    if (!String(p.name || '').trim()) errs.push('称呼');
    if (!String(c.email || '').trim() && !String(c.phone || '').trim() && !String(c.wechat || '').trim()) errs.push('至少一项联系方式');
    return errs;
  };

  GMS.validateCase = function (c) {
    c = c || {};
    var errs = [];
    if (!String(c.title || '').trim()) errs.push('项目标题');
    if (!c.start) errs.push('起始时间');
    ['s', 't', 'a', 'r'].forEach(function (k) {
      if (!String(c[k] || '').trim()) errs.push(k.toUpperCase());
    });
    return errs;
  };

  GMS.ratingLabel = function (n) {
    var item = GMS.RATING_LEVELS.find(function (x) { return x.value === Number(n); });
    return item ? item.label : '达成目标';
  };
})(window.GMS);
