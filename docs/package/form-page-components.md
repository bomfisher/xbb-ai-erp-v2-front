# 新建编辑页与动态字段组件规范

## 当前子档容器协议

主子档表单中，`fieldType="50"` 表示子档容器，而不是具体 SKU 选择器。外层 `attr` 动态对齐
`data[attr][]`；例如 `attr: "items"` 对应 `data.items[]`，`attr: "product"` 对应 `data.product[]`。
容器的横向列定义在 `subField`，其中 SKU 选择字段使用 `fieldType="12"` 与
`businessSelectConfig`（`businessType/productType = "product-sku"`）。

公共 `DynamicSubTableField.vue` 负责按 `subField` 创建和删除行，以及把多选 SKU 的
`linePatch` 回填为多行。业务页面只消费外层容器，不得扫描 `items.*` 或复制产品扩行逻辑。

本文档说明 `apps/admin-web` 新建页、编辑页如何消费后端 `headList + data` 协议，以及普通
`fieldType` 如何映射到字段组件。本文覆盖普通文本、枚举、单选和开关字段；`fieldType 12`
和 `fieldType 50` 的业务选择协议不在本文展开，统一参考
[`field-business-select.md`](./field-business-select.md)。

## 一、快速模型

```text
新建/编辑业务页面
  ├─ 请求 addItem / updateItem
  ├─ 解包 ApiEnvelope.data
  ├─ payload.headList → 字段定义
  └─ payload.data     → 表单初始值
            ↓
    normalizeFormData
            ↓
    FormDrawerShell
      └─ DynamicFormSection
           ├─ groupFieldsBySection
           └─ DynamicFormField
                ├─ resolveFieldKind(fieldType)
                ├─ readFieldValue(attr)
                ├─ 普通字段原生控件
                └─ 12/50 → 选择器专用分支
```

页面层负责请求、保存、草稿、错误和业务动作；公共表单组件负责按元数据渲染控件以及读写
`formData`。不要在 `DynamicFormField` 中写客户、供应商、采购等领域判断。

## 二、代码导航

| 目标 | 首先查看 | 作用 |
| --- | --- | --- |
| 新建/编辑抽屉壳 | `apps/admin-web/src/components/form/FormDrawerShell.vue` | loading、错误、关闭和插槽 |
| 字段类型分发 | `apps/admin-web/src/components/form/formSchema.ts` | `resolveFieldKind` 类型映射 |
| 单字段渲染 | `apps/admin-web/src/components/form/DynamicFormField.vue` | 控件、禁用态、值读写 |
| 分组和明细行 | `apps/admin-web/src/components/form/DynamicFormSection.vue` | `main` 和明细区渲染 |
| 字段选择协议 | `apps/admin-web/src/components/list/types.ts` | `HeaderField`、`SaveItemPayload` |
| 客户完整实现 | `apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue` | 通用表单、草稿、保存 |
| 商品特殊实现 | `apps/admin-web/src/modules/product/list/ProductCreateDrawer.vue` | `main + skus[]` 和产品字段 |
| 12/50 选择字段 | `field-business-select.md` | 通用业务选择与产品选择协议 |
| 字段测试 | `apps/admin-web/src/components/form/formSchema.spec.ts` | 类型映射和数据读写 |
| 分组测试 | `apps/admin-web/src/components/form/DynamicFormSection.spec.ts` | 分组、明细行和响应式更新 |

## 三、字段协议

新建/编辑接口返回：

```ts
type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  data: T
}
```

每个字段至少包含：

```ts
type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
  businessSelectConfig?: BusinessSelectConfig
  productSelectConfig?: ProductSelectConfig
}
```

字段的显示顺序以 `headList` 返回顺序为准。`attr` 同时决定字段分组和数据读写路径，例如：

| `attr` | 分组 | 数据位置 |
| --- | --- | --- |
| `main.customerName` | 基础信息 | `formData.main.customerName` |
| `contacts.contactName` | 联系人 | `formData.contacts[rowIndex].contactName` |
| `addresses.detailAddress` | 地址 | `formData.addresses[rowIndex].detailAddress` |
| `items.skuId` | 商品明细 | 由商品页面自己的数据适配层处理 |

当前通用 `DynamicFormSection` 支持的分组是 `main`、`contacts`、`addresses`、`bankAccounts`、
`invoiceProfiles`。未知分组会被 `groupFieldsBySection` 忽略，不会自动创建新区域。

## 四、普通 fieldType 对应组件

映射唯一入口是 `apps/admin-web/src/components/form/formSchema.ts` 的 `resolveFieldKind`。
新页面不要自行写一套 `fieldType` 判断。

| 后端 `fieldType` | 别名 | `FormFieldKind` | 实际控件 | 值格式 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `1` | `input`、`input-number`、`textarea` | `text` | `<input type="text">` | 字符串 | 当前实现统一为文本输入；别名不会改变控件 |
| `8` | `select` | `select` | `<select>` | 选项值字符串 | 选项来自 `itemList` |
| `11` | `radio` | `radio` | 是/否两个 radio | `'1'` / `'0'` | 当前组件固定为布尔语义 |
| `19` | `switch` | `switch` | 自定义 switch 按钮 | `'1'` / `'0'` | 当前组件固定为启用/关闭语义 |
| `12` | `business-select-user` | 业务选择分支 | `BusinessDataSelectField` | 稳定 ID | 本文排除，见业务选择文档 |
| `16` | `business-select` | `business-select` | `BusinessDataSelectField` | 稳定 ID | 本文不展开，按业务选择文档处理 |
| `50` | `product-select` | `product-select` | `ProductDataSelectField` | 产品/SKU ID | 本文排除，见业务选择文档 |
| 其他 | 无 | `readonly` | 只读文本 | 原值转字符串 | 未知类型不得猜测为输入框 |

注意：用户需求中指定的 `12` 和 `50` 必须按选择器文档处理；当前代码中 `12` 会复用
`BusinessDataSelectField`，`50` 会进入产品专用分支。两者都不能降级为普通文本或普通下拉框。

## 五、普通字段行为

### 5.1 文本字段：1

`fieldType = 1` 以及 `input`、`input-number`、`textarea` 当前都渲染为普通文本输入框：

- 初始值通过 `readFieldValue(formData, field.attr, rowIndex)` 读取。
- 输入事件通过 `writeFieldValue` 写回对应 `main` 或明细行。
- `editable !== 1` 时控件禁用。
- 空值显示为空字符串；未知字段类型才显示 `—`。

后端如果需要真正的数字校验、多行文本或日期控件，不能只新增别名。应先扩展
`FormFieldKind`、渲染分支、值转换和测试，再约定新的 `fieldType`。

### 5.2 枚举下拉：8

`fieldType = 8` 或 `select` 渲染 `<select>`：

- 选项优先使用 `item.itemCode ?? item.value` 作为值。
- 展示文本优先使用 `item.itemName ?? item.label ?? item.text`。
- `itemList` 为空时仍渲染下拉框，但只有“请选择”选项。
- 值写回为字符串，不要在页面层随意转数字。

### 5.3 是非单选：11

`fieldType = 11` 或 `radio` 固定渲染“是/否”：

- 选中“是”写入 `'1'`。
- 选中“否”写入 `'0'`。
- 回显时只有字符串 `'1'` 视为“是”，其他值视为“否”。
- `editable !== 1` 时两个 radio 都禁用。

它不是由 `itemList` 动态生成的枚举。若业务需要三态或自定义选项，应使用 `fieldType = 8`。

### 5.4 开关：19

`fieldType = 19` 或 `switch` 使用自定义按钮：

- 当前值为 `'1'` 时显示“启用”。
- 当前值为其他值时显示“关闭”。
- 点击后只写入 `'1'` 或 `'0'`。
- `editable !== 1` 时按钮禁用。

不要用 `Boolean(value)` 判断开关，因为字符串 `'0'` 在 JavaScript 中是真值。

## 六、表单数据读写规则

### 6.1 统一通过 schema 工具读写

```ts
const value = readFieldValue(formData, field.attr, rowIndex)
writeFieldValue(formData, field.attr, nextValue, rowIndex)
```

不要在字段组件里直接拼接 `formData[field.attr]`。工具函数会区分 `main` 对象和数组型
明细区，并保证同一套字段组件可用于主表和明细行。

### 6.2 新建和编辑都要标准化数据

接口返回的 `data` 可能缺少部分数组或 `sectionState`。页面收到 payload 后应调用：

```ts
formData.value = normalizeFormData(payload.value.data)
```

标准化结果至少包含：

```ts
{
  main: {},
  contacts: [],
  addresses: [],
  bankAccounts: [],
  invoiceProfiles: [],
  sectionState: {
    contacts: 0,
    addresses: 0,
    bankAccounts: 0,
    invoiceProfiles: 0,
  },
}
```

编辑时保留接口已有明细和开关状态；新建时使用空对象和空数组。不要在 `DynamicFormField`
中补全整个表单对象。

### 6.3 明细区

`DynamicFormSection` 对非 `main` 分组按明细行渲染：

1. `sectionState[key] !== 1` 时显示“添加”按钮。
2. 点击后打开分组，并按 `headList` 创建一行空数据。
3. 每行字段接收对应的 `rowIndex`。
4. 关闭分组只更新 `sectionState`，不自动删除数组数据。

页面提交前必须确认后端对“关闭分组但数组仍有数据”的语义。如果后端要求关闭即清空，
应在业务保存适配层处理，不要偷偷修改公共 `closeSection` 的通用行为。

## 七、新建编辑页装配流程

### 7.1 加载

页面根据 `mode` 请求新建或编辑 payload：

```ts
payload.value = mode === 'edit'
  ? await fetchUpdatePayload(id)
  : await fetchCreatePayload()

formData.value = normalizeFormData(payload.value.data)
```

请求必须经业务 API 模块和 `@xbb-erp/api-sdk`，页面不直接创建 Axios 实例或新增 `fetch`。

### 7.2 渲染

通用客户/供应商表单：

```vue
<FormDrawerShell
  :open="open"
  :title="drawerTitle"
  :description="drawerDescription"
  :loading="loading"
  :error-message="loadErrorMessage"
  @close="emit('close')"
>
  <DynamicFormSection
    v-if="payload"
    :head-list="payload.headList"
    :form-data="formData"
  />

  <template #header-actions>
    <!-- 业务页面放置保存、草稿等动作 -->
  </template>
</FormDrawerShell>
```

商品等非标准 `main + 明细分组` 数据模型，可以复用 `FormDrawerShell` 和 `DynamicFormField`，
但由业务页面自行切分字段和维护明细行，参考 `ProductCreateDrawer.vue`。

### 7.3 保存

公共字段组件只修改 `formData`，不发保存请求。页面或业务 API 负责：

- 保存草稿：携带草稿标识和当前 `formData`。
- 正式保存：执行必填校验、数据转换和业务提交。
- 成功后向列表页派发 `saved`，由列表页刷新第 1 页。
- 失败时保留当前表单值并显示可定位的错误。

## 八、12/50 选择字段边界

本节只定义跳转规则，不复制选择器协议：

- `fieldType = 12`：当前映射到 `BusinessDataSelectField`，按业务选择配置和用户选择协议处理。
- `fieldType = 50`：当前映射到 `ProductDataSelectField`，按产品/SKU 专用协议处理。
- `50` 不能伪装成通用 `BUSINESS(16)`；产品接口地址和表头协议由产品选择器维护。
- 选择字段通常保存稳定 ID；展示文案通过按 ID 回显或选择结果维护。
- 选择结果的 `linePatch` 由 `DynamicFormField` 写回当前 `main` 或明细行。

完整协议、接口、单选/多选和联调要求见 [`field-business-select.md`](./field-business-select.md)。

## 九、Harness 排查地图

```text
新建/编辑字段异常
├─ 字段不显示？
│  ├─ 检查 payload.headList 是否来自 data
│  ├─ 检查 attr 是否包含已支持分组
│  └─ 检查 DynamicFormSection 是否收到 headList
├─ 字段显示只读？
│  ├─ 检查 fieldType 是否为 1/8/11/19/12/16/50
│  ├─ 检查 resolveFieldKind 是否返回预期类型
│  └─ 12/50 检查对应 config 是否存在
├─ 输入后保存值没变？
│  ├─ 检查 readFieldValue 的 section.field 路径
│  ├─ 检查 writeFieldValue 的 rowIndex
│  └─ 检查是否错误地直接改了 formData[field.attr]
├─ 下拉没有选项？
│  ├─ 检查 fieldType 是否为 8
│  ├─ 检查 itemList 是否返回
│  └─ 检查 itemCode/value 与 itemName/label/text
├─ 是非/开关状态反了？
│  ├─ 检查接口值是否使用字符串 '1'/'0'
│  └─ 不要用 Boolean('0') 判断状态
├─ 明细字段串行覆盖？
│  ├─ 检查每个 DynamicFormField 是否传 rowIndex
│  ├─ 检查对应数组是否已有 row
│  └─ 检查 attr 是否属于正确 section
├─ 编辑回显为空？
│  ├─ 检查 normalizeFormData 是否保留 data
│  ├─ 检查 attr 与返回对象字段名
│  └─ 12/50 转到选择器文档检查按 ID 回显接口
└─ 保存成功但列表不刷新？
   ├─ 检查抽屉是否 emit('saved')
   ├─ 检查列表页是否监听 @saved
   └─ 检查列表刷新是否调用 loadList(1)
```

## 十、生成与验收清单

- [ ] 已确认是通用 `main + 明细分组`，还是商品等自定义数据模型。
- [ ] 已定义 `headList` 和 `data` 类型，并从 `ApiEnvelope.data` 解包。
- [ ] 已调用 `normalizeFormData`，没有在页面中手写零散默认结构。
- [ ] 普通字段使用 `DynamicFormField`，没有在业务页重复实现 1/8/11/19 控件。
- [ ] `fieldType 12` 和 `50` 已转到业务选择文档，没有混入普通字段分支。
- [ ] 字段读写使用 `readFieldValue`、`writeFieldValue`，明细字段传递 `rowIndex`。
- [ ] `editable !== 1` 的控件不可编辑，`required === 1` 显示必填标识。
- [ ] 新建、编辑、加载失败、保存失败和保存成功刷新均有测试覆盖。
- [ ] 受影响包执行 `pnpm lint`、`pnpm typecheck` 和 Vitest 测试。

## 十一、参考入口

- 通用新建编辑页：`apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue`
- 商品特殊新建编辑页：`apps/admin-web/src/modules/product/list/ProductCreateDrawer.vue`
- 字段类型解析：`apps/admin-web/src/components/form/formSchema.ts`
- 单字段渲染：`apps/admin-web/src/components/form/DynamicFormField.vue`
- 分组渲染：`apps/admin-web/src/components/form/DynamicFormSection.vue`
- 抽屉壳：`apps/admin-web/src/components/form/FormDrawerShell.vue`
- 业务/产品选择字段：`docs/package/field-business-select.md`
