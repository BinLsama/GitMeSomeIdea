# GitMeSomeIdea

> 该网站用于有意向于参与策划/产品等行业的人士编写和导出自己的作品集。

一个纯静态、零后端的作品集生成网站。所有内容只保存在用户自己的浏览器里，不上传服务器，不做持久化存储；清除浏览器站点数据后自动清空。

## 功能

- **5 套平面设计模板**，一键切换、全站同步：
  | 模板 | 视觉风格 | 适用方向 |
  |---|---|---|
  | `grid` 秩序网格 | 橄榄绿 / 米白，方格矩阵 + 衬线大字 | 产品 / 系统策划 |
  | `editorial` 编辑画册 | 深绿 / 暖黄，大图块 + 竖排小标 | 内容 / 品牌策划 |
  | `pulse` 创意脉冲 | 荧光绿 / 黑白，线框编号 + 粗体混排 | 游戏 / 创意策划 |
  | `sunrise` 柔和展陈 | 暖橙→雾蓝渐变 + 大圆留白 | 活动策划 / 策展执行 |
  | `mono` 极简提案 | 灰橄榄 / 白细线 + 衬线英文 | 实施顾问 / 项目交付 |
- **三个页面**：
  1. `index.html` — 网站介绍、模板选择、流程说明、隐私与数据管理
  2. `resume.html` — 个人简历介绍（称呼、联系方式、通讯地址、个人技能、个人经历、教育背景）+ 实时预览
  3. `stars.html` — STAR 案例编写与预览导出（起止月份选择、五档成效自评、STAR 提示词占位、凭证图、JSON 导入导出、打印导出 PDF）
- **本地隐私**：IndexedDB 存储，最多 10 张凭证图（单张 ≤5MB，压缩后总计 ≤3MB），PDF 目标 ≤20MB；无账号、无上传、无统计脚本。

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
- `dist/site/`：可部署静态站（`index.html`、`resume.html`、`stars.html`、`schema.json`、`assets/`），可直接推送到 GitHub Pages 或任意静态托管；
- `dist/GitMeSomeIdea-site.zip`：上述站点的压缩包，适合上传/分发。

## 目录结构

```
GitMeSomeIdea/
├── index.html             # 页 1：自我介绍 / 模板入口
├── resume.html            # 页 2：个人简历介绍
├── stars.html             # 页 3：STAR 预览与导出
├── schema.json            # 由 pydantic 导出的 JSON Schema
├── assets/
│   ├── css/tokens.css     # 5 套模板主题变量
│   ├── css/base.css       # 通用布局、组件、打印样式
│   └── js/{schema.js, store.js, app.js}
├── tools/
│   ├── models.py          # pydantic 数据模型 + CLI（导出 Schema / 校验）
│   ├── build.py           # 离线构建（Jinja2 渲染 + 组装站点 + 打包）
│   └── templates/example.html.j2
├── examples/sample-data.json  # 脱敏示例数据
├── requirements.txt       # pydantic / jinja2
├── LICENSE                # MIT
└── .nojekyll
```

## 数据与隐私说明

1. 所有资料保存在浏览器 IndexedDB（数据库名 `gitmesomeidea`）；点击「清空本地数据」或在浏览器中清除「Cookie 及其他站点数据」即自动删除。导出的 JSON / PDF 文件由你自行保管。
2. 本网站仅作个人学习交流使用，谨慎输入个人隐私内容，妥善处理个人资料。
3. 禁止上传违反国家法律法规以及反动色情黄色暴力等内容。
4. 该网站使用生成式人工智能协助完成，如有bug请反馈开发者。

示例用户为「埃文斯李 / EvansLee」，技能标签默认留空，仅以输入框 placeholder 提示填写方式。

## 路线

- 当前版本：三页面 UI、按钮反馈、5 套模板切换、IndexedDB 读写、JSON 导入导出、打印视图导出 PDF；`tools/` 下已具备 pydantic Schema 导出、Jinja2 离线构建与 `dist/site` + ZIP 打包。
- 后续版本：`pdf-lib` 直出 PDF（替代打印另存）、三岗位内容模板（策划 / 产品 / 实施各自的文案骨架与词库）、GitHub Actions 自动构建发布。

## License

MIT
