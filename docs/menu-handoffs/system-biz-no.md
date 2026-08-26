# 待人工开通：编号管理

- 负责人：未指定
- 菜单父级编码：system
- 菜单路由：`/management/system/biz-no/list`
- 页面组件：`management/system/biz-no/list`
- 权限码：`system:biz-no:view,system:biz-no:save`

## 开通动作

1. 在菜单数据库中创建或启用叶子菜单，并设置上述父级、路由和组件路径。
2. 为需访问编号管理的角色授予上述菜单及权限。
3. 使用具备权限的测试账号调用 `POST /erp/v1/menu/list`，确认返回叶子节点。
4. 将响应 JSON 交给 `scripts/validate_menu_activation.py --menu-response <文件> --require-active` 复核。
