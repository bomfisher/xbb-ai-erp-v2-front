#!/usr/bin/env python3
"""生成需交由后端开发执行的数据库菜单开通交接单。"""

import argparse
from pathlib import Path

from page_spec import load_page_spec, menu_spec, required_string


def handoff(spec: dict[str, object]) -> str:
    menu = menu_spec(spec)
    if menu.get("provisioning") != "MANUAL":
        raise ValueError("当前脚本仅支持 provisioning: MANUAL")
    return f'''# 待人工开通：{menu.get("menuName", "未命名菜单")}\n\n- 负责人：{menu.get("owner", "未指定")}\n- 菜单父级编码：{menu.get("parentMenuCode", "未指定")}\n- 菜单路由：`{required_string(spec, "routePath")}`\n- 页面组件：`{required_string(spec, "componentPath")}`\n- 权限码：`{menu.get("permissionCodes", "未指定")}`\n\n## 开通动作\n\n1. 在菜单数据库中创建或启用叶子菜单，并设置上述父级、路由和组件路径。\n2. 为需访问采购入库的角色授予上述菜单及权限。\n3. 使用具备权限的测试账号调用 `POST /erp/v1/menu/list`，确认返回叶子节点。\n4. 将响应 JSON 交给 `scripts/validate_menu_activation.py --menu-response <文件> --require-active` 复核。\n'''


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    content = handoff(load_page_spec(args.spec))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(content, encoding="utf-8")
    print(f"菜单开通交接单已生成：{args.output}")


if __name__ == "__main__":
    main()
