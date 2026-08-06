#!/usr/bin/env python3
import argparse
from pathlib import Path

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("--module", required=True)
    parser.add_argument("--feature", required=True)
    parser.add_argument("--component-name", required=True)
    args = parser.parse_args()
    module_dir = args.project_root / "apps/admin-web/src/modules" / args.module / args.feature
    required = [module_dir / f"{args.component_name}ListPage.vue", module_dir / f"{args.component_name}Drawer.vue", module_dir / f"{args.feature}Api.ts"]
    missing = [str(path) for path in required if not path.is_file()]
    if missing:
        raise ValueError(f"缺少生成页面文件：{', '.join(missing)}")
    forbidden = module_dir / f"{args.component_name}ItemListPage.vue"
    if forbidden.exists():
        raise ValueError(f"从表不应生成独立页面：{forbidden}")
    api_source = (module_dir / f"{args.feature}Api.ts").read_text(encoding="utf-8")
    if "@xbb-erp/api-sdk" not in api_source or "fetch(" in api_source:
        raise ValueError("页面 API Adapter 必须使用 @xbb-erp/api-sdk，禁止直接 fetch")
    router_source = (args.project_root / "apps/admin-web/src/router.ts").read_text(encoding="utf-8")
    registry_source = (args.project_root / "apps/admin-web/src/pageRegistry.ts").read_text(encoding="utf-8")
    if args.component_name not in router_source or args.component_name not in registry_source:
        raise ValueError("ROOT_PAGE 必须同时注册 router 和 pageRegistry")
    print("前端页面生成范围校验通过")

if __name__ == "__main__":
    main()
