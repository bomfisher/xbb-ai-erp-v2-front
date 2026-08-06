# BUSINESS 业务单选字段前端实现说明

## 当前产品子档协议

`fieldType="50"` 在主子档表单中表示产品子档容器：其 `attr` 是 `data` 中数组的动态键，列
定义位于 `subField`。具体产品 SKU 选择使用 `fieldType="12" + businessSelectConfig`，配置应
包含 `businessType: "product-sku"`、`productType: "product-sku"`、`businessCode` 和
`requestPayload`。`DynamicSubTableField.vue` 以此协议渲染表格、行操作和多选扩行；本节优先于
本文其余历史 PRODUCT 选择器说明。

## 1. 适用范围

后端 `xbb.ai.erp.base.common.filed.FieldTypeEnum#BUSINESS` 的值为 `16`。前端将它解释为“业务数据选择字段”，通过后端下发的 `businessSelectConfig` 动态决定查询接口和展示方式。

产品 Product 是例外：选择产品或产品 SKU 不使用 `BUSINESS(16)`，必须使用 `xbb.ai.erp.base.common.filed.FieldTypeEnum#PRODUCT(50)`，并接入产品专用字段渲染和产品接口协议。

## 2. 字段协议

公共类型位于 `apps/admin-web/src/components/list/types.ts`：

```ts
type BusinessSelectConfig = {
  businessType: string
  providerCode?: string
  quickSearchUrl?: string
  dialogSearchUrl?: string
  getByIdUrl?: string
  requestPayload?: Record<string, unknown>
  placeholder?: string
  dialogTitle?: string
  multiple?: boolean
}
```

`HeaderField` 通过 `businessSelectConfig` 接收该配置。前端不根据 `attr`、字段名称或业务页面路径猜测业务类型，优先使用后端明确下发的 URL；未下发 URL 时，才通过 `businessSelectRegistry` 按 `businessType/providerCode` 查找已注册 provider。

业务选择候选统一使用以下结构：

| 属性 | 说明 |
| --- | --- |
| `id` | 业务对象稳定 ID，单选字段最终回填值 |
| `code` | 业务编码，可选 |
| `name` | 业务名称，可选 |
| `label` | 前端优先展示文案，可选 |
| `linePatch` | 选择后联动回填的字段键值，可选 |

## 3. 动态渲染链路

### 3.1 类型映射

`apps/admin-web/src/components/form/formSchema.ts` 的 `resolveFieldKind` 将：

- `12`、`16` 或对应选择器别名 → 业务选择分支；`12` 当前兼容用户业务选择字段。
- `50` 或 `product-select` → 产品专用类型，由 `ProductDataSelectField.vue` 处理，不得落入通用 `business-select`。

未知类型继续渲染为只读文本，避免前端静默猜测字段语义。

### 3.2 通用组件

`apps/admin-web/src/components/form/DynamicFormField.vue` 在字段类型为业务选择且存在 `businessSelectConfig` 时渲染 `BusinessDataSelectField.vue`，并负责：

1. 通过 `readFieldValue` 读取当前 ID。
2. 通过 `writeFieldValue` 写回选中 ID。
3. 单选场景处理 `selected` 事件。
4. 存在 `linePatch` 时，将回填键值写入当前 `main` 或明细行。

`BusinessDataSelectField.vue` 提供三条请求路径：

- `getByIdUrl`：组件接收到已有 ID 或编辑数据加载时回显展示文案。
- `quickSearchUrl`：输入关键字后获取联想候选。
- `dialogSearchUrl`：打开弹窗后按关键字和分页条件查询。

所有请求都合并 `requestPayload`，例如 `corpid`，再追加 `keyword`、`id`、`pageNum`、`pageSize` 等交互参数。

### 3.3 单选与多选

- `multiple` 缺省或为 `false`：选中一条数据后立即回填 ID 并关闭弹窗。
- `multiple = true`：弹窗内维护选中 ID 集合，确认后通过 `selected-multiple` 事件返回候选列表。
- 已有值显示清空按钮，清空时向上触发 `update:modelValue(null)`。
- 展示文案优先级为 `label → name → code → id`。

## 4. Provider 注册原则

`apps/admin-web/src/components/form/businessSelectRegistry.ts` 只登记通用业务选择类型，例如 `supplier`、`member`。Provider 仅提供默认的三个接口地址；如果后端下发完整 URL，则以后端配置为准。

新增业务类型时：

1. 后端先定义 `businessType`、候选 VO 和三个查询接口。
2. 前端补充 provider 或由后端直接下发 URL。
3. 在表单协议测试中覆盖 `12/16 → business-select`、快捷搜索、弹窗查询和按 ID 回显。

不要在组件内增加“如果字段名包含 product 就走产品接口”一类隐式分支。

## 5. Product 类型边界

选择产品 Product、产品 SKU 或产品专属对象时，前端必须识别后端返回的 `FieldTypeEnum.PRODUCT(50)`，使用产品模块提供的专用字段组件/选择器：

- 不把 `50` 当作 `16` 的别名。
- 不在 `businessSelectRegistry` 中用 `businessType = product` 伪装通用业务单选。
- 产品接口地址只维护在 `apps/admin-web/src/components/form/productSelectApi.ts`，不接受后端下发 URL。
- 产品选择器使用 `productSelectConfig` 获取业务码和上下文；产品弹窗表头严格读取接口返回的 `headList`，采购明细表格严格读取单据表单返回的 `headList`。
- 产品选择器可以返回 SKU、规格、可采购状态及明细行补丁等产品专属数据，协议由产品模块维护。

如果后端错误地把产品字段返回为 `BUSINESS(16)`，前端应按协议缺陷处理并推动后端修正，不在页面中偷偷兼容。

## 6. 联调与验收

- 字段元数据包含 `fieldType = "12"` 或 `"16"`，并带有完整 `businessSelectConfig`。
- 快捷搜索请求包含 `requestPayload + keyword`，弹窗请求包含 `requestPayload + keyword + pageNum + pageSize`。
- 编辑场景可通过 `getByIdUrl` 将已有 ID 转成展示文案。
- 选中候选后只保存稳定 ID；需要联动字段时使用 `linePatch` 明确回填。
- 请求失败应显示可定位的错误，不吞掉后端响应。
- 产品字段元数据使用 `fieldType = "50"` 与 `productSelectConfig`，并由产品专用渲染分支处理。

后端选择接口参考：

- 产品 SKU 快捷搜索：`docs/api/endpoints/product-business-select-quick-search.md`
- 产品 SKU 弹窗搜索：`docs/api/endpoints/product-business-select-dialog-search.md`
- 产品 SKU 按 ID 回显：`docs/api/endpoints/product-business-select-get-by-id.md`
