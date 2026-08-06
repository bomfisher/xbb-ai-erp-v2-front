"""读取前端页面交付规格。"""

from pathlib import Path


def load_page_spec(path: Path) -> dict[str, object]:
    result: dict[str, object] = {}
    section: dict[str, str] | None = None
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        if not raw_line.strip() or raw_line.lstrip().startswith("#"):
            continue
        indent = len(raw_line) - len(raw_line.lstrip())
        key, separator, raw_value = raw_line.strip().partition(":")
        if not separator:
            raise ValueError(f"无法解析规格行：{raw_line}")
        value = raw_value.strip().strip("\"'")
        if indent == 0:
            if value:
                result[key] = value
                section = None
            else:
                section = {}
                result[key] = section
        elif section is not None:
            section[key] = value
        else:
            raise ValueError(f"不支持的嵌套规格：{raw_line}")
    return result


def required_string(spec: dict[str, object], key: str) -> str:
    value = spec.get(key)
    if not isinstance(value, str) or not value:
        raise ValueError(f"页面规格缺少 {key}")
    return value


def menu_spec(spec: dict[str, object]) -> dict[str, str]:
    menu = spec.get("menu")
    if not isinstance(menu, dict):
        raise ValueError("页面规格缺少 menu 配置")
    return {key: value for key, value in menu.items() if isinstance(value, str)}
