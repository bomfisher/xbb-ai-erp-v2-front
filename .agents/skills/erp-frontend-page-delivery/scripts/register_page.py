#!/usr/bin/env python3
import argparse
from pathlib import Path

from validate_page_spec import parse_spec


def insert_after(path: Path, anchor: str, insert: str) -> None:
    content = path.read_text(encoding="utf-8")
    if insert in content:
        print(f"已注册：{path}")
        return
    if anchor not in content:
        raise ValueError(f"无法定位注册位置：{path}")
    path.write_text(content.replace(anchor, anchor + insert, 1), encoding="utf-8")
    print(f"已更新：{path}")


def insert_before(path: Path, anchor: str, insert: str) -> None:
    content = path.read_text(encoding="utf-8")
    if insert in content:
        print(f"已注册：{path}")
        return
    if anchor not in content:
        raise ValueError(f"无法定位注册位置：{path}")
    path.write_text(content.replace(anchor, insert + anchor, 1), encoding="utf-8")
    print(f"已更新：{path}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("spec", type=Path)
    args = parser.parse_args()
    spec = parse_spec(args.spec)
    component_name = spec["componentName"]
    import_line = f"import {component_name}ListPage from './modules/{spec['module']}/{spec['feature']}/{component_name}ListPage.vue'\n"
    registry = args.project_root / "apps/admin-web/src/pageRegistry.ts"
    router = args.project_root / "apps/admin-web/src/router.ts"
    import_anchor = "import SupplierListPage from './modules/supplier/list/SupplierListPage.vue'\n"
    insert_after(registry, import_anchor, import_line)
    insert_after(registry, "  'management/org/structure/list': OrgStructurePage,\n", f"  '{spec['registryKey']}': {component_name}ListPage,\n")
    insert_after(router, import_anchor, import_line)
    route = f"          {{\n            path: '{spec['routePath'].lstrip('/')}',\n            name: '{spec['routeName']}',\n            component: {component_name}ListPage,\n          }},\n"
    insert_before(router, "          {\n            path: 'management/org/structures',\n            name: 'org-structure-page',\n            component: OrgStructurePage,\n          },\n", route)


if __name__ == "__main__":
    main()
