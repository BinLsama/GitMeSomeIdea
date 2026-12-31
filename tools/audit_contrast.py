"""GitMeSomeIdea · 主题配色对比度检查（WCAG 2.x 相对亮度）

解析 assets/css/tokens.css 中 5 套主题的 CSS 变量，检查关键配色对是否达到下限：
  - 正文 ink / bg ≥ 7.0，次要文字 ink-soft / bg ≥ 4.5
  - 强调文字 accent-text / bg、/ surface ≥ 4.5
  - 主按钮文字 accent-ink / accent ≥ 4.5；hero 主按钮 ≥ 4.5
  - Hero 标题 hero-ink / hero-bg ≥ 4.5；强调字 hero-em / hero-bg ≥ 4.5（渐变取所有色标最小值）
  - 危险色 danger / surface ≥ 4.5；SWOT 四色 / surface ≥ 4.5

用法：python tools/audit_contrast.py   （失败返回退出码 1）
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS = ROOT / "assets" / "css" / "tokens.css"
THEMES = ("grid", "editorial", "pulse", "sunrise", "mono")


def _lum(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

    def f(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a: str, b: str) -> float:
    la, lb = _lum(a), _lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def parse_blocks(css: str) -> dict[str, dict[str, str]]:
    blocks: dict[str, dict[str, str]] = {}
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel, body = m.group(1).strip(), m.group(2)
        if sel.startswith("@"):
            continue
        values = {k.strip(): v.strip() for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;]+);", body)}
        if not values:
            continue
        if ":root" in sel:
            blocks.setdefault("root", {}).update(values)
        for theme in re.findall(r'data-theme="(\w+)"', sel):
            blocks.setdefault(theme, {}).update(values)
    return blocks


def merged(blocks: dict[str, dict[str, str]], theme: str) -> dict[str, str]:
    out = dict(blocks.get("root", {}))
    out.update(blocks.get(theme, {}))
    return out


def resolve(v: str, merged_vars: dict[str, str], depth: int = 0) -> str:
    v = v.strip()
    m = re.fullmatch(r"var\((--[\w-]+)\)", v)
    if m and depth < 5:
        return resolve(merged_vars.get(m.group(1), ""), merged_vars, depth + 1)
    return v


def hexes(value: str) -> list[str]:
    return re.findall(r"#[0-9a-fA-F]{6}", value)


def ratio_min(fg: str, bg_value: str) -> float:
    stops = hexes(bg_value)
    if not stops:
        return 0.0
    return min(contrast(fg, s) for s in stops)


def audit() -> list[str]:
    css = TOKENS.read_text(encoding="utf-8")
    blocks = parse_blocks(css)
    problems: list[str] = []

    checks = [
        ("ink", "bg", 7.0, "正文"),
        ("ink-soft", "bg", 4.5, "次要文字"),
        ("accent-text", "bg", 4.5, "强调文字/背景"),
        ("accent-text", "surface", 4.5, "强调文字/卡片"),
        ("accent-ink", "accent", 4.5, "主按钮/标签"),
        ("hero-ink", "hero-bg", 4.5, "Hero 正文"),
        ("hero-em", "hero-bg", 4.5, "Hero 强调字"),
        ("hero-btn-ink", "hero-btn-bg", 4.5, "Hero 主按钮"),
        ("danger", "surface", 4.5, "危险操作文字"),
        ("danger", "bg", 4.5, "危险操作文字/背景"),
    ]
    root = merged(blocks, "grid")
    for swot in ("--swot-s", "--swot-w", "--swot-o", "--swot-t"):
        color = root.get(swot, "")
        if not color:
            problems.append(f"缺少 {swot}")
            continue
        for base in ("bg", "surface"):
            r = contrast(color, resolve(root.get("--" + base, ""), root))
            if r < 4.5:
                problems.append(f"[全局] {swot} 对 {base} 对比度 {r:.2f} < 4.5")

    for theme in THEMES:
        mv = merged(blocks, theme)
        for fg_name, bg_name, minimum, label in checks:
            fg_raw, bg_raw = mv.get(f"--{fg_name}"), mv.get(f"--{bg_name}")
            if not fg_raw or not bg_raw:
                problems.append(f"[{theme}] 缺少 --{fg_name} 或 --{bg_name}")
                continue
            fg = resolve(fg_raw, mv)
            bg = resolve(bg_raw, mv)
            if not fg.startswith("#") or "#" not in bg:
                problems.append(f"[{theme}] 无法解析 --{fg_name}={fg_raw} 或 --{bg_name}={bg_raw}")
                continue
            r = ratio_min(fg, bg)
            if r < minimum:
                problems.append(f"[{theme}] {label}（--{fg_name} {fg} / --{bg_name}）对比度 {r:.2f} < {minimum}")
        print(f"[contrast] {theme}: 检查完成")

    return problems


def main() -> int:
    problems = audit()
    if problems:
        print("KS_CONTRAST_FAIL")
        for item in problems:
            print("  -", item)
        return 1
    print("KS_CONTRAST_OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
