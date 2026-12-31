"""GitMeSomeIdea · 离线构建脚本（方案 A：Python 只做离线构建，不接触任何用户数据）

流程：
  1. 用 pydantic 校验 examples/sample-data.json
  2. 导出 schema.json（数据契约，供浏览器端与文档使用）
  3. 用 Jinja2 渲染只读示例作品集 dist/example.html
  4. 组装可部署静态站 dist/site/（4 个页面 + assets + schema.json），并检查资源引用完整性与主题对比度
  5. 打包 dist/GitMeSomeIdea-site.zip

用法：
    python tools/build.py
    python tools/build.py --no-zip
    python tools/build.py --dist-dir dist
"""
from __future__ import annotations

import argparse
import re
import shutil
import sys
import zipfile
from datetime import datetime
from pathlib import Path

try:
    from jinja2 import Environment, FileSystemLoader, select_autoescape
except ModuleNotFoundError:  # pragma: no cover
    sys.stderr.write("缺少依赖：请先执行  pip install -r requirements.txt\n")
    raise SystemExit(2)

from models import SCHEMA_PATH, SAMPLE_PATH, export_schema, load_and_validate
from audit_contrast import audit as audit_contrast

ROOT = Path(__file__).resolve().parent.parent
TOOLS = Path(__file__).resolve().parent
TEMPLATES = TOOLS / "templates"

SITE_PAGES = ("index.html", "resume.html", "stars.html", "swot策划案编写.html")
RATING_LABELS = {
    1: "探索尝试",
    2: "有产出",
    3: "达成目标",
    4: "超预期",
    5: "可复用方法论",
}
ASSET_REF = re.compile(r'(?:src|href)="(assets/[^"]+)"')


def render_example(data, out_path: Path) -> Path:
    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES)),
        autoescape=select_autoescape(["html", "xml"]),
        trim_blocks=True,
        lstrip_blocks=True,
    )
    template = env.get_template("example.html.j2")
    html = template.render(
        portfolio=data,
        rating_labels=RATING_LABELS,
        built_at=datetime.now().strftime("%Y-%m-%d %H:%M"),
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    return out_path


def check_asset_refs() -> list[str]:
    missing = []
    for page in SITE_PAGES:
        html = (ROOT / page).read_text(encoding="utf-8")
        for ref in ASSET_REF.findall(html):
            if not (ROOT / ref).exists():
                missing.append(f"{page} -> {ref}")
    return missing


def assemble_site(dist_dir: Path) -> Path:
    site = dist_dir / "site"
    if site.exists():
        shutil.rmtree(site)
    site.mkdir(parents=True)
    for page in SITE_PAGES:
        shutil.copy2(ROOT / page, site / page)
    shutil.copy2(SCHEMA_PATH, site / "schema.json")
    shutil.copytree(ROOT / "assets", site / "assets")
    shutil.copy2(ROOT / ".nojekyll", site / ".nojekyll")
    return site


def zip_site(site: Path, zip_path: Path) -> Path:
    if zip_path.exists():
        zip_path.unlink()
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file in sorted(site.rglob("*")):
            if file.is_file():
                zf.write(file, file.relative_to(site).as_posix())
    return zip_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GitMeSomeIdea 离线构建")
    parser.add_argument("--dist-dir", default=str(ROOT / "dist"), help="输出目录（默认 dist/）")
    parser.add_argument("--no-zip", action="store_true", help="不打包 zip")
    args = parser.parse_args(argv)

    dist_dir = Path(args.dist_dir)
    dist_dir.mkdir(parents=True, exist_ok=True)

    # 1. 校验示例数据
    data = load_and_validate(SAMPLE_PATH)
    print(f"[1/5] 示例数据校验通过：{data.profile.name} / {data.profile.alias}，案例 {len(data.cases)} 条")

    # 2. 导出 Schema
    export_schema(SCHEMA_PATH)
    print(f"[2/5] 已导出数据契约：{SCHEMA_PATH.relative_to(ROOT)}")

    # 3. 资源引用检查
    missing = check_asset_refs()
    if missing:
        print("[3/5] 资源引用缺失：")
        for item in missing:
            print("      -", item)
        return 1
    print("[3/5] 页面资源引用完整")
    contrast_problems = audit_contrast()
    if contrast_problems:
        print("[3/5] 主题配色对比度未通过：")
        for item in contrast_problems:
            print("      -", item)
        return 1
    print("      主题配色对比度通过（5 套主题）")

    # 4. 渲染示例页
    example = render_example(data, dist_dir / "example.html")
    print(f"[4/5] 已渲染只读示例页：{example.relative_to(ROOT)}")

    # 5. 组装站点 + 打包
    site = assemble_site(dist_dir)
    print(f"[5/5] 已组装可部署站点：{site.relative_to(ROOT)}（{sum(1 for _ in site.rglob('*') if _.is_file())} 个文件）")
    if not args.no_zip:
        zip_path = zip_site(site, dist_dir / "GitMeSomeIdea-site.zip")
        print(f"      已打包：{zip_path.relative_to(ROOT)}（{zip_path.stat().st_size} bytes）")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
