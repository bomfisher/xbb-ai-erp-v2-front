# 商品 SKU-供应商关系维护与通用业务数据选择器设计

## 1. 目标

本期在前后端同时落地两件事：

- 商品 SKU 与供应商的多对多关系维护页
- 面向未来业务复用的通用业务数据选择器

其中关系维护页负责维护 SKU 与 Supplier 的绑定、默认关系、采购条款；通用业务数据选择器负责解决“表单字段需要通过接口选取业务对象”的交互问题，并先以供应商为第一种业务类型落地。

本期范围内要求：

- 商品侧从 SPU 列表进入“供应商关系”独立页
- 供应商侧也可以进入同一关系页，并带上供应商上下文
- 关系页支持按 SKU / 按供应商 两种视角查看
- 关系新建/编辑抽屉中，供应商字段改为接口驱动的业务选择控件
- 业务选择同时支持快捷搜索与弹窗搜索
- `addItem` / `updateItem` 都返回足够的前端配置，让前端知道该字段选择什么业务、调用哪些接口

本期不包含：

- 采购下单链路接入该关系
- 通用 provider 注册中心或跨模块插件化体系
- 多业务类型一次性全部落地，只先支持 supplier

## 2. 背景

当前系统已有商品模块、供应商模块与基础动态表单，但缺少“选择业务数据”的统一能力。

已有问题：

- 关系页原先只能靠静态选项或已有值回显，不支持真正的业务检索
- 动态表单字段类型中，没有一类专门表达“通过接口选业务对象”
- 商品与供应商之间缺少独立、完整的关系维护入口
- 从业务上下文进入关系页后，页面缺少返回来源页的能力

因此本期设计拆成两层：

1. 业务层：补 SKU-Supplier 关系页与后端关系接口
2. 能力层：补通用业务数据选择器，未来其他业务字段也能复用

## 3. 总体方案

### 3.1 关系维护入口

统一采用独立关系页方案：

- 商品列表行操作进入：`sku-supplier-relation-list?view=sku&spuId=<spuId>`
- 供应商列表行操作进入：`sku-supplier-relation-list?view=supplier&supplierId=<supplierId>`

关系页本身支持：

- 解析路由上下文
- 根据上下文切换列表列头与过滤范围
- 展示上下文提示文案
- 提供“返回商品列表 / 返回供应商列表”按钮

### 3.2 通用业务数据选择器

前端新增通用组件：

- `apps/admin-web/src/components/form/BusinessDataSelectField.vue`

后端沿用既有字段类型编码 `FieldTypeEnum.BUSINESS(16)`，前端把该类型映射到业务选择控件 `business-select`。

字段协议新增：

- `HeaderField.businessSelectConfig`

由后端通过 `addItem` / `updateItem` 返回字段元数据时一并下发，让前端在运行时知道：

- 这个字段选择的业务类型是什么
- 快捷搜索接口地址
- 弹窗搜索接口地址
- 已有值回显接口地址
- 默认请求体要带哪些固定业务上下文
- 占位文案与弹窗标题

### 3.3 供应商作为首个业务类型

供应商是本期第一种业务选择类型，后端新增 3 个接口：

- `POST /erp/v1/supplier/businessSelect/quickSearch`
- `POST /erp/v1/supplier/businessSelect/dialogSearch`
- `POST /erp/v1/supplier/businessSelect/getById`

前端只关心通用协议，不写死 supplier 细节；supplier 只是第一种配置实例。

## 4. 前端设计

## 4.1 字段协议

前端公共类型放在：

- `apps/admin-web/src/components/list/types.ts`

新增或扩展：

- `BusinessSelectOption`
- `BusinessSelectDialogResult`
- `BusinessSelectConfig`
- `HeaderField.businessSelectConfig`

关键约束：

- `BusinessSelectOption` 最少包含 `id`
- 可选字段统一走 `code` / `name` / `label`
- 弹窗结果除 `list` 外，还允许后端返回 `headList` 作为表头元数据

## 4.2 动态表单字段映射

动态字段渲染中，把字段类型 `16` 映射到 `business-select`，最终渲染：

- `BusinessDataSelectField.vue`

该组件需要支持 4 种行为：

1. **已有值回显**：根据 `modelValue` 调 `getByIdUrl` 换取展示文案
2. **快捷搜索**：用户在输入框变更关键字时调用 `quickSearchUrl`
3. **弹窗搜索**：点击右侧“选择”按钮后，弹窗内调用 `dialogSearchUrl`
4. **取消选择**：已有值时出现“取消”按钮，清空字段值

## 4.3 弹窗交互

弹窗最终交互约束如下：

- 支持右上角“关闭”按钮
- 点击遮罩关闭
- 每次打开弹窗时，重置弹窗关键字与结果，不受上一次选择结果影响
- 弹窗显示表头，不只显示数据体
- 弹窗内有独立搜索输入和“查询”按钮
- 选择一行后关闭弹窗，并把 `id` 回填给表单值
- 显示文本优先顺序：`label -> name -> code`

弹窗内部搜索区最终结构：

- 输入框：`data-field="dialog-keyword"`
- 查询按钮：`data-action="search-business-select"`

## 4.4 关系页

主页面：

- `apps/admin-web/src/modules/product/skuSupplierRelation/SkuSupplierRelationListPage.vue`

页面职责：

- 解析 `view` / `spuId` / `supplierId`
- 在 SKU 上下文下预加载 SKU 选项
- 根据 `view` 切换列头
- 新增关系、编辑关系、查看历史、执行设默认/启停/删除等动作
- 提供上下文返回按钮

返回逻辑：

- 有 `spuId` 时显示“返回商品列表”，点击跳 `product-list`
- 有 `supplierId` 时显示“返回供应商列表”，点击跳 `supplier-list`

## 4.5 抽屉表单

关系抽屉中的供应商字段不再依赖静态 options，而是依赖后端下发的：

- `supplierSelectConfig`

前端在组装保存页数据时，将该配置挂到对应字段头上，让 `DynamicFormField` 自动渲染成业务选择控件。

## 4.6 测试策略

前端使用 Vitest 覆盖以下行为：

- 当前值可通过 `getById` 正确回显
- 快捷搜索后可选择结果
- 弹窗打开后能展示表头并选择结果
- 弹窗可关闭、重开时关键字重置
- 已选择值支持取消
- 弹窗内独立关键字搜索会重新请求 `dialogSearch`
- 关系页在 supplier 上下文下能返回供应商列表

## 5. 后端设计

## 5.1 关系维护返回体增强

商品关系维护的 `addItem` / `updateItem` 返回体新增：

- `supplierSelectConfig`

位置：

- `SkuSupplierRelationSaveItemVO`

内容包括：

- `businessType`
- `quickSearchUrl`
- `dialogSearchUrl`
- `getByIdUrl`
- `requestPayload`
- `placeholder`
- `dialogTitle`

由 `SkuSupplierRelationAdminAssembler.buildSupplierSelectConfig(corpid)` 统一构造。

## 5.2 供应商业务选择接口

控制器：

- `SupplierAdminController`

新增接口：

- `businessSelectQuickSearch(SupplierBusinessSelectQueryDTO dto)`
- `businessSelectDialogSearch(SupplierBusinessSelectQueryDTO dto)`
- `businessSelectGetById(SupplierBusinessSelectQueryDTO dto)`

查询 DTO 统一使用：

- `SupplierBusinessSelectQueryDTO`

核心字段：

- `corpid`
- `id`
- `keyword`
- `pageNum`
- `pageSize`

## 5.3 查询实现

查询实现放在：

- `SupplierQueryAppServiceImpl`

实现约束：

- `quickSearch` 返回轻量列表
- `dialogSearch` 返回 `ListBaseVO`，携带分页信息
- `getById` 根据 `id + corpid` 返回单个对象
- 查询结果统一转成 `SupplierBusinessSelectOptionVO`

返回字段：

- `id`
- `code`
- `name`
- `label`

其中 `label` 用于前端直接展示，如：`SUP-001 杭州供应商`

## 5.4 接口与异常约束

- 所有接口继续使用 `ResultVO.success()` 包装
- 业务查询参数统一通过 DTO 接收，不散列参数
- `id` 缺失时，`getById` 抛业务异常
- 查询逻辑尽量复用 repository 查询结果，避免无意义重复查询

## 5.5 后端测试

后端使用定向测试锁定：

- `SupplierBusinessSelectControllerTest`
- `SupplierBusinessSelectQueryServiceTest`
- `SkuSupplierRelationAdminAppServiceTest`

重点验证：

- 3 个新接口控制器映射存在
- quick search / dialog search / get by id 正常返回
- `supplierSelectConfig` 已由 product relation `addItem` / `updateItem` 下发

## 6. 数据流

### 6.1 新建关系

1. 前端打开关系抽屉，调用 `/erp/v1/product/sku-supplier-relation/addItem`
2. 后端返回主数据、SKU options、supplier options、`supplierSelectConfig`
3. 前端渲染供应商业务选择控件
4. 用户可通过快捷搜索或弹窗搜索选择供应商
5. 保存时提交 `supplierId`

### 6.2 编辑关系

1. 前端打开编辑抽屉，调用 `/erp/v1/product/sku-supplier-relation/updateItem`
2. 后端返回当前关系数据与 `supplierSelectConfig`
3. 前端依据已有 `supplierId` 调 `getById` 回显展示文本
4. 用户可重新搜索并切换供应商

## 7. 取舍说明

本期没有直接建立“多业务注册中心”，而是选择“后端字段配置 + 前端通用组件”的最小可扩展方案，原因是：

- 当前只明确了 supplier 一个真实业务场景
- 先把协议层跑通，比过早抽象 provider 更稳妥
- 后续如果有 customer、product、warehouse 等业务选择需求，只需按同样协议新增接口与配置

这保证了本期改动足够聚焦，也保留了未来扩展空间。

## 8. 当前实现结果对齐

当前代码已经实现并验证：

- SKU-Supplier 独立关系页
- 商品/供应商双上下文入口
- 关系页返回来源页
- 通用业务选择控件
- supplier 业务选择三类接口
- 关系抽屉 `supplierSelectConfig` 下发
- 弹窗关闭、重置、取消选择、表头展示、独立弹窗搜索

后续仍可继续补充：

- 业务聚合文档同步
- 更多业务类型的 businessSelect 配置复用
- 弹窗分页翻页交互
