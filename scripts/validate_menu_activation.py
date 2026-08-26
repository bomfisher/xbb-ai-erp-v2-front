#!/usr/bin/env python3
"""校验菜单接口返回值与前端页面契约是否一致。"""

import argparse
import json
from pathlib import Path

from page_spec import load_page_spec, required_string


def leaf_nodes(nodes: list[object]) -> list[dict[str, object]]:
    result: list[dict[str, object]] = []
    for node in nodes:
        if not isinstance(node, dict):
            continue
        children = node.get("children")
        if isinstance(children, list) and children:
            result.extend(leaf_nodes(children))
        else:
            result.append(node)
    return result


def validate_frontend(project_root: Path, spec: dict[str, object]) -> None:
    app_root = project_root / "apps/admin-web/src"
    component_file = app_root / required_string(spec, "componentFile")
    registry = (app_root / "pageRegistry.ts").read_text(encoding="utf-8")
    router = (app_root / "router.ts").read_text(encoding="utf-8")
    component_path = required_string(spec, "componentPath").lstrip("/")
    registry_entry = f"'{component_path}':"
    route_entry = f"path: '{required_string(spec, 'routePath').removeprefix('/')}'"
    if required_string(spec, "componentPath") != required_string(spec, "registryKey"):
        raise ValueError("componentPath 必须与 registryKey 一致")
    if not component_file.is_file() or registry_entry not in registry or route_entry not in router:
        raise ValueError("前端页面、注册表或路由未完成接入")


def validate_menu_response(response_path: Path, spec: dict[str, object]) -> None:
    response = json.loads(response_path.read_text(encoding="utf-8"))
    data = response.get("data", response) if isinstance(response, dict) else {}
    nodes = data.get("list", []) if isinstance(data, dict) else []
    expected_route = required_string(spec, "routePath")
    expected_component = required_string(spec, "componentPath").lstrip("/")
    if not any(node.get("routePath") == expected_route and str(node.get("componentPath", "")).lstrip("/") == expected_component for node in leaf_nodes(nodes)):
        raise ValueError(f"menu/list 未返回菜单：{expected_route} -> {expected_component}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", type=Path, required=True)
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("--menu-response", type=Path)
    parser.add_argument("--require-active", action="store_true")
    args = parser.parse_args()
    spec = load_page_spec(args.spec)
    validate_frontend(args.project_root.resolve(), spec)
    if args.menu_response:
        validate_menu_response(args.menu_response, spec)
        print("前端接入及 menu/list 菜单激活校验通过")
    elif args.require_active:
        raise ValueError("缺少 menu/list 响应文件，无法确认数据库菜单已开通")
    else:
        print("前端接入校验通过；菜单数据库开通待后端开发完成")


if __name__ == "__main__":
    main()
