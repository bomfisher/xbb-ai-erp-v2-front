# 前端组件与协议文档

`docs/package/` 是后台前端公共组件、动态页面协议和业务模块对接文档的统一目录。

## 文档地图

| 文档 | 内容 | 使用场景 |
| --- | --- | --- |
| [`list-page-navigation.md`](./list-page-navigation.md) | 列表页和表单页导航索引 | 代码生成、评审、问题定位入口 |
| [`list-page-components.md`](./list-page-components.md) | 列表页组件、接口和数据流规范 | 新建或排查列表页 |
| [`form-page-components.md`](./form-page-components.md) | 新建编辑页字段组件和 `fieldType` 映射 | 新建或排查动态表单 |
| [`field-business-select.md`](./field-business-select.md) | `fieldType 12/16` 选择与 `fieldType 50` 子档容器协议 | 业务选择、产品明细和回显 |
| [`product-module-components.md`](./product-module-components.md) | 商品列表、SKU、新建编辑和保存对接 | 商品模块开发 |

## 目录约定

- 所有后台前端组件、动态页面、字段协议和模块对接文档统一放在 `docs/package/`。
- 文档按“组件/协议/模块”命名，不再新增 `docs/kn/`、`docs/component/` 等平级目录。
- `docs/前端技术规约.md` 和 `docs/前端架构设计文档.md` 是仓库级技术文档，保留在 `docs/` 根目录。
- `docs/UI/` 是视觉参考资产目录，不与实现规范混用。
- `docs/superpowers/` 是历史设计和计划归档目录，不作为日常组件文档入口。

## 推荐阅读路径

```text
任务/问题
  ↓
list-page-navigation.md
  ├─ 列表页 → list-page-components.md
  ├─ 新建编辑页 → form-page-components.md
  ├─ fieldType 12/16/50 → field-business-select.md
  └─ 商品特殊模型 → product-module-components.md
```
