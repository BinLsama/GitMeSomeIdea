#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一键更新 WorkBuddy 线上页：构建 → 覆盖导入 → 重新发布 → 设为互联网公开可见。

用法：
    python tools/push_workbuddy.py

说明：
    - 节点 ID 固定为 aExnMQrJIm67KQrEKoi5Ui（GitMeSomeIdea 线上页）。
    - 发布后自动调用 set_public_scope.py 设置 org_and_public，
      避免每次重新发布后变成仅组织内可见、又要手动改权限。
    - WorkBuddy 版本号变化时自动在 versions 目录下查找最新版本里的 page 脚本。
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NODE_ID = "aExnMQrJIm67KQrEKoi5Ui"
ZIP_PATH = ROOT / "dist" / "GitMeSomeIdea-site.zip"
PAGE_GLOB = "*/resources/app.asar.unpacked/resources/plugins/workbuddy-builtin/skills/library/page"
SCOPE = "org_and_public"


def fail(msg: str) -> "NoReturn":  # type: ignore[name-defined]
    print(f"[失败] {msg}")
    sys.exit(1)


def find_page_dir() -> Path:
    local_app_data = os.environ.get("LOCALAPPDATA", "")
    bases = [
        Path(local_app_data) / "Programs" / "WorkBuddy" / "versions" if local_app_data else None,
        Path.home() / "AppData" / "Local" / "Programs" / "WorkBuddy" / "versions",
    ]
    found: list[tuple[tuple, Path]] = []
    for base in bases:
        if not base or not base.is_dir():
            continue
        for cand in base.glob(PAGE_GLOB):
            if (cand / "import_html.py").is_file() and (cand / "publish_page.py").is_file():
                m = re.match(r"^(\d+(?:\.\d+)*)", cand.relative_to(base).parts[0])
                key = tuple(int(x) for x in m.group(1).split(".")) if m else (0,)
                found.append((key, cand))

    if not found:
        fail("未找到 WorkBuddy 的 page 脚本目录，请确认 WorkBuddy 已安装")
    found.sort(key=lambda item: item[0], reverse=True)
    return found[0][1]


def run(cmd: list[str], cwd: Path = ROOT) -> str:
    print("$ " + " ".join(str(c) for c in cmd))
    proc = subprocess.run(
        [str(c) for c in cmd],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    out = (proc.stdout or "") + (proc.stderr or "")
    if out.strip():
        print(out.rstrip())
    if proc.returncode != 0:
        fail(f"命令退出码 {proc.returncode}：{cmd[1] if len(cmd) > 1 else cmd[0]}")
    return out


def main() -> None:
    page = find_page_dir()
    print(f"WorkBuddy 脚本目录：{page}")

    # 1) 构建（校验示例数据 + 导出 Schema + 组装 dist/site + 打包 zip）
    out = run([sys.executable, ROOT / "tools" / "build.py"])
    if "已打包" not in out:
        fail("构建未产出 zip，请检查 tools/build.py 输出")
    if not ZIP_PATH.is_file():
        fail(f"找不到构建产物：{ZIP_PATH}")

    # 2) 覆盖导入到已有节点
    out = run([
        sys.executable, page / "import_html.py", str(ZIP_PATH),
        "--file-name", "GitMeSomeIdea.zip",
        "--node-block-id", NODE_ID,
    ])
    if "KS_IMPORT_OK" not in out:
        fail("导入失败，未返回 KS_IMPORT_OK")

    # 3) 重新发布（发布态是冻结版本）
    out = run([sys.executable, page / "publish_page.py", "--node-id", NODE_ID])
    if "KS_PAGE_PUBLISH" not in out:
        fail("发布失败，未返回 KS_PAGE_PUBLISH")
    link = ""
    for line in out.splitlines():
        if line.startswith("KS_PAGE_PUBLISH"):
            parts = line.split("\t", 1)
            if len(parts) == 2:
                link = parts[1].strip()

    # 4) 设为互联网公开可见（对所有访问者开放，无需登录 / 手动改权限）
    out = run([
        sys.executable, page / "set_public_scope.py",
        "--node-id", NODE_ID, "--scope", SCOPE,
    ])
    if "KS_PAGE_SCOPE" not in out:
        fail("设置公开范围失败，未返回 KS_PAGE_SCOPE")

    print("")
    print("完成：已更新并公开发布")
    if link:
        print(f"访问链接：{link}")
    print("可见范围：org_and_public（企业内与互联网公开可见）")


if __name__ == "__main__":
    main()
