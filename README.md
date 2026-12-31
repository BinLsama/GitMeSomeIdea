# GitMeSomeIdea

> 该网站用于有意向于参与策划/产品等行业的人士编写和导出自己的作品集。

一个纯静态、零后端的作品集生成网站。所有内容只保存在用户自己的浏览器里，不上传服务器，不做持久化存储；清除浏览器站点数据后自动清空。

## 功能

- **5 套平面设计模板**，一键切换、全站同步：
  | 模板 | 视觉风格 | 适用方向 |
  |---|---|---|
  | `grid` 秩序网格 | 橄榄绿 / 米白，方格矩阵 + 留白大字 | 产品 / 系统策划 |
  | `editorial` 编辑画册 | 深绿 / 暖黄，大图块 + 竖排小标 | 内容 / 品牌策划 |
  | `pulse` 创意脉冲 | 荧光绿 / 黑白，线框编号 + 粗体混排 | 游戏 / 创意策划 |
  | `sunrise` 柔和展陈 | 暖橙→雾蓝渐变 + 大圆留白 | 活动策划 / 策展执行 |
  | `mono` 极简提案 | 灰橄榄 / 白细线 + 极简排版 | 实施顾问 / 项目交付 |
- **四个页面**：
  1. `index.html` — 网站介绍、模板选择、流程说明、隐私与数据管理
  2. `resume.html` — 个人简历介绍（称呼、联系方式、通讯地址、个人技能、个人经历、教育背景）+ 实时预览，支持 **证件照与工作 / 现场照片上传**，以及 **经典简报 / 杂志简报 / 衬线简报** 三种简历版式（预览与 PDF 共用同一套版式）
  3. `stars.html` — STAR 案例编写与预览导出（起止月份选择、五档成效自评、STAR 提示词占位、凭证图与全站配额显示、数据管理下拉、打印导出带主题样式与封面的 PDF）；**预览小卡多设备自适应**：≥1120 三栏右侧 sticky、1000–1119 紧凑三栏、700–999 列表变顶部横滑条 + 编辑/预览两栏、≤699 预览改为底部抽屉（右下角「预览卡片」呼出，可关闭）
  4. `swot策划案编写.html` — 策划案快速编写（时间轴 + **五档进度** / SWOT 四色区分 / 计划投入 / 目标成果 / 定量完成；**长按模板头部或按住手柄上下拖拽排序**；**人天默认按 8h 工作日换算，可切换 8h / 24h**；数据复盘抽屉含纵柱图、刻度与柱顶数值；导出 PDF / XLSX / CSV / JSON）
- **整体导出 PDF**：首页 / 简历 / STAR 页的「整体导出」按钮可勾选 **封面 + 个人简历 + 作品集（STAR 案例）** 合并导出，并可选择 **3 种封面样式**（简约留白 / 杂志编辑 / 活力色块）与 **3 种简历版式**；每个版面带主题装饰（页眉色带、页脚、背景装饰、卡片色条），数字自动加粗（位数越大字重越强：500 → 700 → 900）并按 K（千）/ W（万）/ M（兆）自动转换，日期、年份、百分比保持原样。
- **视觉与可读性**：顶部统一「模板主题」紧凑下拉（四页一致）；眉标全站连续编号 01–06；首屏强调色、主按钮、SWOT 四色、危险操作色均按 WCAG 对比度下限调校，`tools/audit_contrast.py` 在构建时自动检查 5 套主题；图标改为内联 SVG（参考阿里 iconfont / Lucide 开源线性图标），不再依赖特殊 Unicode 符号。
- **极简提案 · 页面颜色**：在首页「极简提案 · 页面颜色」面板选主色 A 与辅色 B（或 6 组预设），前端按 HSL 插值生成 7 级色阶与升降调并注入 CSS 变量，整页配色与打印导出 PDF 同步变化；仅对 `mono` 极简提案主题生效，选择保存在浏览器本地。
- **字体**：正文与标题统一使用阿里巴巴普惠体 3.0（Regular / Medium，GB2312 子集 woff2，约 1.9MB；另配数字专用 ExtraBold / Black 子集做位数加粗），提升长文阅读体验；编号与时间戳保留等宽字体。
- **本地隐私**：IndexedDB 存储，全站最多 10 张图片（凭证图 + 证件照 + 工作照片共用配额；单张 ≤5MB，压缩后总计 ≤3MB），PDF 目标 ≤20MB；无账号、无上传、无统计脚本。
- **数据管理**：简历 / STAR / 策划案页把「导出 / 导入 JSON、恢复示例、清空本地数据」收进「数据管理」下拉，清空与删除等不可逆操作使用柔和红色警示并二次确认。

## 本地运行

直接双击 `index.html` 即可；或在本目录起一个静态服务：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

> 建议用本地服务而非 `file://` 打开，以保证 IndexedDB 在各页面间稳定共享。

## 部署到 GitHub Pages

1. 将本目录推送到公开仓库（如 `GitMeSomeIdea`）。
2. Settings → Pages → Source 选 `main` / `(root)`，保存。
3. 约 1 分钟后访问 `https://<用户名>.github.io/GitMeSomeIdea/`。

`.nojekyll` 已包含，静态资源无需构建步骤。

完整的手动推送与更新流程（GitHub + WorkBuddy，含命令与排错）已加密打包为 `DEPLOY.7z`；给协作 Agent 的项目记忆为 `MEMORY.7z`。两个包使用同一口令（向项目维护者索取），读取时请勿解压留明文，可参考 `MEMORY.7z` 内的内存读取方式。

> WorkBuddy 线上页（配置好本机 WorkBuddy 后）：`python tools/push_workbuddy.py` 一条命令完成 构建 → 覆盖导入 → 重新发布 → 设为互联网公开可见（`org_and_public`，所有访问者可看，无需手动改权限）。

## Python 离线构建（可选）

Python 只做离线构建与数据契约导出，不接触任何用户数据（用户数据始终只存在浏览器 IndexedDB 中）。

```bash
pip install -r requirements.txt

# 导出 JSON Schema（数据契约，浏览器端字段与之对应）
python tools/models.py export-schema        # 生成 schema.json

# 校验示例数据
python tools/models.py validate examples/sample-data.json

# 一键离线构建：校验 → 导出 Schema → 渲染只读示例页 → 组装 dist/site → 打包 zip
python tools/build.py
```

构建产物：

- `dist/example.html`：由 `examples/sample-data.json` 经 Jinja2 渲染的只读示例作品集；
- `dist/site/`：可部署静态站（4 个页面 `index.html` / `resume.html` / `stars.html` / `swot策划案编写.html` + `schema.json` + `assets/`，共 19 个文件），可直接推送到 GitHub Pages 或任意静态托管；
- `dist/GitMeSomeIdea-site.zip`：上述站点的压缩包，适合上传/分发。

## 目录结构

```
GitMeSomeIdea/
├── index.html             # 页 1：自我介绍 / 模板入口
├── resume.html            # 页 2：个人简历介绍
├── stars.html             # 页 3：STAR 预览与导出
├── swot策划案编写.html      # 页 4：策划案快速编写（长按上下拖拽排序）
├── schema.json            # 由 pydantic 导出的 JSON Schema
├── assets/
│   ├── css/tokens.css     # 5 套主题变量（含对比度兜底 token）+ @font-face
│   ├── css/base.css       # 通用布局、组件、3 套简历版式、3 套封面打印样式
│   ├── fonts/             # 阿里巴巴普惠体 3.0 子集 woff2（Regular / Medium + 数字专用 ExtraBold / Black）
│   └── js/{schema.js, store.js, icons.js, ui.js, resumeview.js, pagecolor.js, app.js}
├── tools/
│   ├── models.py          # pydantic 数据模型 + CLI（导出 Schema / 校验）
│   ├── build.py           # 离线构建（Jinja2 渲染 + 组装站点 + 打包 + 对比度检查）
│   ├── audit_contrast.py  # 5 套主题关键配色对 WCAG 对比度检查
│   ├── push_workbuddy.py  # WorkBuddy 一键发布（构建 → 导入 → 发布 → 设互联网公开可见）
│   └── templates/example.html.j2
├── examples/sample-data.json  # 脱敏示例数据
├── requirements.txt       # pydantic / jinja2
├── DEPLOY.7z              # 加密的推送指南（口令向维护者索取）
├── MEMORY.7z              # 加密的 Agent 记忆文件
├── LICENSE                # MIT
└── .nojekyll
```

## 数据与隐私说明

1. 所有资料保存在浏览器 IndexedDB（数据库名 `gitmesomeidea`）；点击「清空本地数据」或在浏览器中清除「Cookie 及其他站点数据」即自动删除。导出的 JSON / PDF 文件由你自行保管。
2. 本网站仅作个人学习交流使用，谨慎输入个人隐私内容，妥善处理个人资料。
3. 禁止上传违反国家法律法规以及反动色情暴力等内容。
4. 该网站使用生成式人工智能协助完成，如有bug请反馈开发者。

示例用户为「埃文斯李 / EvansLee」，技能标签默认留空，仅以输入框 placeholder 提示填写方式。

## 路线

- 当前版本：三页面 UI、按钮反馈、5 套模板切换、IndexedDB 读写、JSON 导入导出、带 5 套主题样式与可选封面的打印导出 PDF（A4 分页）；`tools/` 下已具备 pydantic Schema 导出、Jinja2 离线构建与 `dist/site` + ZIP 打包。
- 后续版本：`pdf-lib` 直出 PDF（替代打印另存）、三岗位内容模板（策划 / 产品 / 实施各自的文案骨架与词库）、GitHub Actions 自动构建发布。

## License

MIT
