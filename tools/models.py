"""GitMeSomeIdea · 数据契约（pydantic v2 模型）与 JSON Schema 导出。

用法：
    python tools/models.py export-schema            # 导出 schema.json 到项目根
    python tools/models.py validate examples/sample-data.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Literal

try:
    from pydantic import BaseModel, Field, field_validator
except ModuleNotFoundError:  # pragma: no cover
    sys.stderr.write("缺少依赖：请先执行  pip install -r requirements.txt\n")
    raise SystemExit(2)

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "schema.json"
SAMPLE_PATH = ROOT / "examples" / "sample-data.json"

SCHEMA_VERSION = 1
THEME_IDS = ("grid", "editorial", "pulse", "sunrise", "mono")
MONTH_PATTERN = r"^(\d{4}-\d{2})?$"


def _check_month(value: str, field_name: str) -> str:
    value = (value or "").strip()
    if value and not (len(value) == 7 and value[4] == "-" and value[:4].isdigit() and value[5:].isdigit()):
        raise ValueError(f"{field_name} 需为 YYYY-MM 格式或留空，收到：{value!r}")
    return value


class Contact(BaseModel):
    email: str = ""
    phone: str = ""
    wechat: str = ""
    website: str = ""


class Address(BaseModel):
    city: str = ""
    detail: str = ""


class Experience(BaseModel):
    id: str = ""
    start: str = ""
    end: str = ""
    org: str = ""
    role: str = ""
    summary: str = ""

    @field_validator("start", "end")
    @classmethod
    def _month(cls, v: str, info) -> str:
        return _check_month(v, info.field_name)


class Education(BaseModel):
    school: str = ""
    major: str = ""
    period: str = ""


class Profile(BaseModel):
    """个人简历介绍（页面 2）。"""

    name: str = ""
    alias: str = ""
    direction: str = ""
    headline: str = ""
    contact: Contact = Contact()
    address: Address = Address()
    avatar: str = ""  # 证件照 blob key（通常为 'avatar'）
    photos: list[str] = []  # 工作 / 现场照片 blob key 列表
    resumeStyle: Literal["classic", "magazine", "serif"] = "classic"
    skills: list[str] = []
    experiences: list[Experience] = []
    education: Education = Education()


class StarCase(BaseModel):
    """STAR 案例（页面 3）。rating 为五档自我评估：1 探索尝试 … 5 可复用方法论。"""

    id: str = ""
    title: str = ""
    start: str = ""
    end: str = ""  # 留空表示「至今」
    rating: int = Field(default=3, ge=1, le=5)
    tags: list[str] = []
    s: str = ""
    t: str = ""
    a: str = ""
    r: str = ""
    images: list[str] = []

    @field_validator("start", "end")
    @classmethod
    def _month(cls, v: str, info) -> str:
        return _check_month(v, info.field_name)


class Settings(BaseModel):
    theme: Literal["grid", "editorial", "pulse", "sunrise", "mono"] = "grid"
    coverStyle: Literal["minimal", "editorial", "vivid"] = "minimal"


class Portfolio(BaseModel):
    """浏览器 IndexedDB / 导出 JSON 的完整数据结构。"""

    schemaVersion: int = SCHEMA_VERSION
    settings: Settings = Settings()
    profile: Profile = Profile()
    cases: list[StarCase] = []
    blobs: dict[str, str] = {}  # 图片 key → dataURL（仅导出 JSON 时出现）


def export_schema(out_path: Path = SCHEMA_PATH) -> Path:
    schema = Portfolio.model_json_schema()
    schema["$schema"] = "https://json-schema.org/draft/2020-12/schema"
    schema["title"] = "GitMeSomeIdea Portfolio"
    schema["description"] = (
        "GitMeSomeIdea 作品集生成网站的数据契约：个人简历（Profile）+ STAR 案例（StarCase）。"
        "浏览器 IndexedDB 与导出 JSON 均遵循本结构。"
    )
    out_path.write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out_path


def load_and_validate(path: Path) -> Portfolio:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return Portfolio.model_validate(raw)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GitMeSomeIdea 数据模型工具")
    sub = parser.add_subparsers(dest="command", required=True)

    p_schema = sub.add_parser("export-schema", help="导出 JSON Schema")
    p_schema.add_argument("--out", default=str(SCHEMA_PATH))

    p_validate = sub.add_parser("validate", help="校验 JSON 是否符合数据契约")
    p_validate.add_argument("path", nargs="?", default=str(SAMPLE_PATH))

    args = parser.parse_args(argv)

    if args.command == "export-schema":
        out = export_schema(Path(args.out))
        print(f"KS_SCHEMA_OK\t{out}")
        return 0

    if args.command == "validate":
        try:
            data = load_and_validate(Path(args.path))
        except Exception as exc:  # noqa: BLE001
            print(f"KS_VALIDATE_FAIL\t{exc}")
            return 1
        print(
            f"KS_VALIDATE_OK\t{args.path}\tprofile={data.profile.name or '未命名'}"
            f"\tcases={len(data.cases)}\ttheme={data.settings.theme}"
        )
        return 0

    return 1


if __name__ == "__main__":
    raise SystemExit(main())
