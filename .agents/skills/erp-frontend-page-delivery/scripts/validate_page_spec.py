#!/usr/bin/env python3
import argparse
from pathlib import Path

REQUIRED_KEYS = {"module", "feature", "pageRole", "routePath", "routeName", "registryKey", "businessCode", "apiPrefix", "componentName"}

def parse_spec(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith(" ") or line.startswith("#") or ":" not in line:
            continue
        key, value = line.split(":", 1)
        values[key.strip()] = value.strip().strip('"')
    return values

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("spec", type=Path)
    args = parser.parse_args()
    spec = parse_spec(args.spec)
    missing = REQUIRED_KEYS - spec.keys()
    if missing:
        raise ValueError(f"规格缺少字段：{', '.join(sorted(missing))}")
    if spec["pageRole"] != "ROOT_PAGE":
        raise ValueError("页面脚手架仅接受 ROOT_PAGE；从表必须声明为 EMBEDDED_SECTION")
    if not spec["routePath"].startswith("/") or not spec["apiPrefix"].startswith("/erp/v1/"):
        raise ValueError("routePath 或 apiPrefix 格式不正确")
    print(f"页面规格校验通过：{spec['componentName']} -> {spec['routePath']}")

if __name__ == "__main__":
    main()
