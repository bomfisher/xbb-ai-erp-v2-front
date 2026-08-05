# 商品常规模块列表/新建/编辑/保存组件对接说明

## 目标

商品模块前端对接参考客户模块的列表页 + 抽屉页模式，但商品保存协议不是客户的 `main + ext`，而是商品特有的 `main + skus[]`。

本说明只覆盖常规模块在 admin-web 中的对接路径：

- 列表
- 新建
- 编辑
- 保存草稿
- 正式保存

## 目录位置

商品模块代码放在：

- `apps/admin-web/src/modules/product/list/ProductListPage.vue`
- `apps/admin-web/src/modules/product/list/ProductCreateDrawer.vue`
- `apps/admin-web/src/modules/product/list/productCreate.ts`

页面注册位置：

- `apps/admin-web/src/router.ts`
- `apps/admin-web/src/pageRegistry.ts`

## 与客户模块的关系

客户模块可直接复用的部分：

- 列表页外壳：`ListPageLayout`
- 筛选区：`ListFilterPanel`
- 表格区：`ListDataTable`
- 分页区：`ListPagination`
- 顶部按钮区：`ListTableHeaderActions`
- 抽屉壳：`FormDrawerShell`
- 字段控件：`DynamicFormField`

客户模块不能直接复用的部分：

- `DynamicFormSection`
- `SaveItemFormData` 的扩展 section 组织方式
- `customerCreate.ts` 中的 `main + ext + sectionState` 提交协议

原因：

- 客户保存协议是 `main + ext`
- 商品保存协议是 `main + skus[]`
- 商品后端字段头包含 `skus.*`
- 当前通用动态分段表单只识别 `contacts/addresses/bankAccounts/invoiceProfiles`

所以商品模块采用的方案是：

- 列表部分继续完全复用客户模块模式
- 抽屉部分复用抽屉壳和单字段组件
- SKU 区域单独做商品专用的多行编辑区

## 列表页对接

列表页文件：`apps/admin-web/src/modules/product/list/ProductListPage.vue`

### 页面初始化请求

页面挂载后并行请求：

- `/erp/v1/common/list/filter`
- `/erp/v1/common/list/header`
- `/erp/v1/common/list/topButton`
- `/erp/v1/common/list/bottomButton`
- `/erp/v1/common/list/rowAction`

请求体统一带：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "businessCode": "PRODUCT"
}
```

然后再请求业务列表接口：

`POST /erp/v1/product/list`

请求体：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "page": 1,
  "pageSize": 20,
  "keyword": "测试"
}
```

注意：商品列表接口当前使用的是 `page/pageSize`，不是客户列表里的 `pageNum/pageSize`。

### 字段映射

商品列表页 `renderCell` 当前映射：

- `main.spuCode -> spuCode`
- `main.spuName -> spuName`
- `main.productType -> productType`
- `main.spuEnableStatus -> spuEnableStatus`

如果后端列表表头继续扩展，只需要在 `renderCell` 内继续补映射关系。

### 行操作

当前按客户模块同样的交互执行：

- 顶部按钮 `ADD` -> 打开新建抽屉
- 行操作 `EDIT` -> 打开编辑抽屉

## 新建/编辑抽屉对接

抽屉文件：`apps/admin-web/src/modules/product/list/ProductCreateDrawer.vue`

### 抽屉打开时的请求

- 新建：`POST /erp/v1/product/addItem`
- 编辑：`POST /erp/v1/product/updateItem`

编辑接口请求体：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "id": 1001
}
```

### 返回结构

商品保存页载荷统一按：

```json
{
  "headList": [],
  "data": {
    "main": {},
    "skus": []
  }
}
```

其中：

- `main` 是 SPU 主档
- `skus` 是 SKU 行数组

### 表单渲染方式

商品抽屉不使用 `DynamicFormSection`。

当前拆分方式：

- `main.*` 字段 -> 基础信息区
- `skus.*` 字段 -> SKU 多行区

拆分函数位置：

- `apps/admin-web/src/modules/product/list/productCreate.ts`
- `splitProductFields(headList)`

SKU 区采用“逐行渲染”的方式：

- 每行是一个 SKU
- 每列字段仍然复用 `DynamicFormField`
- 行级别支持“添加 SKU / 删除 SKU”

## 保存草稿与正式保存对接

API 封装文件：`apps/admin-web/src/modules/product/list/productCreate.ts`

### 保存草稿

接口：`POST /erp/v1/product/saveDraft`

提交体：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "main": { ... },
  "skus": [ ... ],
  "draftMeta": {
    "draftId": 1,
    "draftCode": "DRAFT-001",
    "draftName": "商品草稿"
  }
}
```

### 正式保存

接口：`POST /erp/v1/product/saveAndSubmit`

提交体与草稿保存一致，都是：

- `main`
- `skus`
- `draftMeta`

### 提交前整理规则

提交前会对 `skus` 做一轮压缩：

- 全字段都为空的 SKU 行不提交
- 至少有一个字段有值的行才提交

函数位置：

- `compactSkuRows()`

## 草稿列表与草稿加载

### 草稿列表

接口：`POST /erp/v1/product/draftList`

返回列表字段：

- `draftId`
- `draftCode`
- `draftName`

前端在抽屉头部按钮区展示“查看草稿”浮层。

### 草稿加载

接口：`POST /erp/v1/product/loadDraft`

请求体：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "draftId": 1
}
```

返回结构重点：

```json
{
  "draftMeta": { ... },
  "detail": {
    "mainData": {
      "main": { ... },
      "skus": [ ... ]
    }
  }
}
```

前端转换时需要取：

- `detail.mainData.main`
- `detail.mainData.skus`

对应转换函数：

- `fromProductDraftDetail()`

## 与通用表单组件的兼容处理

商品后端 `headList.fieldType` 当前来自后端 `ProductFieldEnum`，值不是客户模块常用的数字编码，而是：

- `input`
- `input-number`
- `textarea`
- `select`

因此前端补了 `resolveFieldKind()` 的兼容：

- `input/input-number/textarea -> text`
- `select -> select`
- `radio -> radio`

文件位置：

- `apps/admin-web/src/components/form/formSchema.ts`

如果后续后端继续增加字段类型，这里需要同步扩展。

## 路由与页面注册

### 路由

文件：`apps/admin-web/src/router.ts`

新增：

- 路径：`/management/master/products`
- 路由名：`product-list`

### 页面注册

文件：`apps/admin-web/src/pageRegistry.ts`

新增：

- `management/master/product/list -> ProductListPage`

用于菜单路由解析时命中真实页面组件。

## 测试建议

商品模块前端测试文件：

- `apps/admin-web/src/modules/product/list/ProductListPage.spec.ts`

建议覆盖以下场景：

- 列表元数据 + 业务列表加载成功
- 点击 `ADD` 打开新建抽屉
- 点击 `EDIT` 打开编辑抽屉
- `addItem/updateItem` 返回 `main + skus[]` 后正确渲染
- 保存草稿提交 `main + skus[]`
- 正式保存提交 `main + skus[]`
- 草稿加载后正确回填 `detail.mainData`
- 未启用规格时限制多 SKU

## 当前已知限制

1. 商品公共筛选元数据当前按最小可用路径处理，可先返回空列表。
2. 商品列表页当前 `conditions` 还没有接入到商品 `/list` 业务接口请求体。
3. `enableSpec = 0` 的前端限制目前只做了最小交互保护，真正规则仍以后端校验为准。
4. 商品列表通用元数据依赖后端存在 `PRODUCT` 的 `ListMetaProvider` 注册，否则 `/erp/v1/common/list/*` 会报“未找到业务编码对应的列表元数据提供者”。

## 参考文件

客户模块参考：

- `apps/admin-web/src/modules/customer/list/CustomerListPage.vue`
- `apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue`
- `apps/admin-web/src/modules/customer/list/customerCreate.ts`

商品模块实现：

- `apps/admin-web/src/modules/product/list/ProductListPage.vue`
- `apps/admin-web/src/modules/product/list/ProductCreateDrawer.vue`
- `apps/admin-web/src/modules/product/list/productCreate.ts`
