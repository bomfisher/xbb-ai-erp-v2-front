# 逆向生成器 DDD Module 输出改造设计

## 1. 目标

将 `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen` 的逆向生成功能升级为面向 DDD module 的输出模式。

本期目标：

- 保留现有数据库逆向入口与 `ModuleSpec` 主流程
- 支持由用户指定 `module` 项目根目录作为输出目标
- 按 `module-customer` 当前 DDD 规范生成完整套件代码骨架
- 生成前检查目标 `module` 下所需 package 目录
- 缺失目录自动创建后继续生成
- 对于计划生成但已存在的文件，默认跳过
- 结束时打印目录创建、文件生成、文件跳过、生成失败的汇总清单

本期不包含：

- 通用多风格模板平台建设
- 面向多个 DDD 风格的模板切换
- 已存在文件的 merge、patch 或半自动更新
- 自动初始化一个全新的 module 工程骨架

## 2. 背景与现状

### 2.1 当前逆向入口

当前逆向工程项目存在两个入口：

- 正式入口：`/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java`
- 手动逆向入口：`/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java`

用户当前主要使用：

- `xbb.ai.erp.codegen.cli.DbTableCodegenCli#main`

该入口当前流程大致为：

1. 读取数据库表结构
2. 组装 `ModuleSpec`
3. 输出 YAML
4. 重新加载并校验 spec
5. 调用 `CodeGenerator` 生成代码

### 2.2 当前生成器问题

现有生成链路中，以下能力耦合过重：

- 生成什么文件
- 文件输出到什么目录
- 模板如何渲染
- 是否跳过已有文件

当前主要问题：

- 模板内容集中在 `TemplateRenderer` 中，结构决策和模板渲染耦合
- 路径组织依赖 preset 与固定目录模式，不适合直接落到指定 module 根目录
- 跳过逻辑偏单点，不适合按文件粒度统一处理
- 很多命名、目录和技术假设写死在当前模板里，已落后于 `module-customer` 的 DDD 结构

### 2.3 当前 DDD 对齐目标

当前应对齐的目标 module 规范来自：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-module-customer`

它实际采用的主干分层是：

- `admin`
- `application`
- `domain`
- `infrastructure`

而不是教科书式的 `interfaces` 命名。

因此本次逆向模板应直接对齐当前已落地的真实规范，而不是另起一套抽象命名体系。

## 3. 关键约束

### 3.1 输入约束

本次新增的核心输入为：

- `module` 项目根目录

例如：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-module-product`

不要求用户首版额外传入 Java 基础包名。

### 3.2 目录约束

生成器应要求目标 module 至少已经具备：

- `src/main/java`
- `src/main/resources`

如果缺少这两个目录中的任意一个，应直接报错退出，不做隐式工程初始化。

### 3.3 文件处理约束

对于本次计划生成的目标文件：

- 文件不存在：生成
- 文件已存在：跳过
- 不覆盖
- 不合并
- 不 patch

最终必须打印被跳过的文件清单。

### 3.4 目录创建约束

对于本次需要写入的 package 目录：

- 如果目录缺失，自动创建
- 只创建本次实际需要的目录，不预先灌入全部空目录

## 4. 总体方案

本次采用“保留主链路 + 抽出 DDD 输出规划层”的中等重构方案。

推荐的新链路为：

`DbTableCodegenCli -> TableMeta -> ModuleSpec -> DddGenerationContext -> DddModuleLayoutPlanner -> DddFilePlan -> CodeGenerator -> Writer -> DddGenerationReport`

核心思路：

- `ModuleSpec` 继续描述业务生成信息
- `moduleRootDir` 作为运行时输入，不强塞入 `ModuleSpec`
- 新增一层 DDD 输出规划能力，统一决定目录、文件、模板和跳过策略
- `CodeGenerator` 不再自己决定应该生成什么，只消费规划结果

## 5. 核心对象设计

### 5.1 DddGenerationContext

职责：

- 聚合 `ModuleSpec`
- 聚合 `moduleRootDir`
- 推导 Java 基础包
- 暴露统一命名信息

建议包含：

- `moduleRootDir`
- `javaSourceRoot`
- `resourceRoot`
- `basePackage`
- `moduleCode`
- `aggregateName`
- `bizName`
- `tableName`
- `fields`
- `primaryKey`
- `routePrefix`
- `templateProfile`

说明：

- `moduleRootDir` 属于运行参数，不属于 `ModuleSpec` 自身的业务定义
- `basePackage` 由 `src/main/java` 下的现有包结构推导得出

### 5.2 DddFilePlan

职责：

- 描述一个待生成文件的完整计划

建议包含：

- `targetPath`
- `packageName`
- `templateType`
- `className`
- `skipIfExists`
- `templateModel`

说明：

- 生成器先拿到整份 `DddFilePlan` 列表，再统一落盘
- 文件存在与否的判断在写入阶段统一处理

### 5.3 DddGenerationReport

职责：

- 汇总本次生成结果

建议包含：

- `createdDirectories`
- `generatedFiles`
- `skippedFiles`
- `failedFiles`

说明：

- 最终控制台输出统一来自该报告对象

## 6. 规划器设计

### 6.1 DddModuleLayoutPlanner

职责：

- 校验 module 根目录
- 推导 Java 基础包
- 决定本次要生成哪些目录
- 决定本次要生成哪些文件
- 为每个文件绑定模板类型与目标 package

输入：

- `DddGenerationContext`

输出：

- `List<DddFilePlan>`

### 6.2 推导规则

Planner 至少应完成以下推导：

- 聚合名，例如 `Product`
- 业务目录名，例如 `product`
- Controller 路径与类名
- DTO / VO 路径与类名
- 应用服务路径与类名
- 领域模型路径与类名
- 持久化对象、Mapper、RepositoryImpl、XML 路径与类名

### 6.3 目录创建策略

Planner 只产出本次实际需要的目录，不为可选模板一次性创建整棵空目录树。

目录创建发生在写入阶段，但目录集合由 Planner 决定。

## 7. package 结构设计

生成器应直接对齐 `module-customer` 已落地结构。

### 7.1 Java 主干结构

- `<moduleRoot>/src/main/java/<basePackage>/admin`
- `<moduleRoot>/src/main/java/<basePackage>/application`
- `<moduleRoot>/src/main/java/<basePackage>/domain`
- `<moduleRoot>/src/main/java/<basePackage>/infrastructure`

### 7.2 推荐预检测并按需创建的 package

- `admin`
- `admin.dto`
- `admin.vo`
- `application`
- `application.assembler`
- `application.service`
- `application.service.impl`
- `application.service.save`
- `application.service.query`
- `application.validator`
- `application.port`
- `application.pojo`
- `application.schema`
- `application.field`
- `application.provider`
- `application.config`
- `domain`
- `domain.model`
- `domain.repository`
- `domain.pojo`
- `domain.config`
- `domain.field`
- `infrastructure`
- `infrastructure.persistence`
- `infrastructure.persistence.po`
- `infrastructure.persistence.mapper`
- `infrastructure.persistence.convertor`
- `infrastructure.persistence.repository`

### 7.3 资源目录

- `<moduleRoot>/src/main/resources/mapper/<bizName>`

## 8. 首版模板分层

### 8.1 必生成模板

以下模板作为完整 DDD 套件的首版稳定骨架：

#### admin

- `*AdminController`
- `*SaveDTO`
- `*QueryDTO`
- `*DetailVO`
- `*ListVO`

#### application

- `*AdminAppService`
- `*AdminAppServiceImpl`
- `*SaveAppServiceImpl`
- `*QueryAppServiceImpl`
- `*AdminAssembler`
- `*Validator`
- `application/pojo/*QueryPojo`

#### domain

- `*` 聚合模型
- `*Repository`
- `domain/pojo/*QueryPojo`

#### infrastructure.persistence

- `*PO`
- `*Mapper`
- `*Mapper.xml`
- `*RepositoryImpl`
- `*Convertor`

### 8.2 可选增强模板

以下模板作为增强位，不要求所有聚合首版都必须落地：

- `application/schema/*`
- `application/field/*`
- `application/provider/*`
- `application/config/*`
- `domain/config/*`
- `domain/field/*`

### 8.3 模板级别

建议生成器内部支持模板级别：

- `core`：只生成必生成模板
- `full`：生成必生成模板和可选增强模板

当前需求建议默认按 `full` 设计结构，但实际首版生成内容仍应优先确保必生成模板稳定可靠。

## 9. 预计生成文件清单

以下以 `Product` 聚合为例。

### 9.1 admin 层

- `.../admin/ProductAdminController.java`
- `.../admin/dto/ProductSaveDTO.java`
- `.../admin/dto/ProductQueryDTO.java`
- `.../admin/vo/ProductDetailVO.java`
- `.../admin/vo/ProductListVO.java`

### 9.2 application 层

- `.../application/assembler/ProductAdminAssembler.java`
- `.../application/service/ProductAdminAppService.java`
- `.../application/service/impl/ProductAdminAppServiceImpl.java`
- `.../application/service/save/ProductSaveAppServiceImpl.java`
- `.../application/service/query/ProductQueryAppServiceImpl.java`
- `.../application/validator/ProductValidator.java`
- `.../application/pojo/ProductQueryPojo.java`

### 9.3 domain 层

- `.../domain/model/Product.java`
- `.../domain/repository/ProductRepository.java`
- `.../domain/pojo/ProductQueryPojo.java`

### 9.4 infrastructure.persistence 层

- `.../infrastructure/persistence/po/ProductPO.java`
- `.../infrastructure/persistence/mapper/ProductMapper.java`
- `.../infrastructure/persistence/convertor/ProductConvertor.java`
- `.../infrastructure/persistence/repository/ProductRepositoryImpl.java`
- `src/main/resources/mapper/product/ProductMapper.xml`

## 10. 关键类改造建议

### 10.1 入口层

#### DbTableCodegenCli

位置：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java`

改造建议：

- 新增 `moduleRootDir` 输入
- 手动逆向入口以 `moduleRootDir` 作为最终输出根
- 保留当前表结构读取与 `ModuleSpec` 组装主流程

#### CodegenCli

位置：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java`

改造建议：

- 增加可选参数 `--module-root-dir`
- 使 YAML 驱动入口与手动入口都能共享新的 module 输出能力

### 10.2 路径层

#### PathResolver

位置：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/strategy/PathResolver.java`

改造建议：

- 保留路径拼接底层能力
- 不再承载 DDD 目录语义
- `admin/dto`、`application/service/save` 这类领域语义应转移到 `DddModuleLayoutPlanner`

### 10.3 生成层

#### CodeGenerator

位置：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/CodeGenerator.java`

改造建议：

- 输入从“spec 驱动直接生成”调整为“消费 `DddFilePlan` 列表”
- 只负责模板渲染与文件写入
- 不再负责决定本次应生成哪些文件

### 10.4 模板层

#### TemplateRenderer

位置：

- `/Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateRenderer.java`

改造建议：

- 只负责渲染
- 模板类型由外部传入
- 至少引入 `TemplateType` 之类的模板枚举
- 可新增 `TemplateModelFactory` 为不同模板准备变量

第一阶段不要求立即把模板外置到文件系统，但必须先把模板结构与目录结构的决策解耦。

## 11. 文件写入与跳过策略

写入逻辑统一为：

- 目录不存在：创建，并记录到 `createdDirectories`
- 文件不存在：生成，并记录到 `generatedFiles`
- 文件已存在：跳过，并记录到 `skippedFiles`
- 渲染或写入失败：记录到 `failedFiles`

当前仅以 `Mapper.xml` 是否存在决定跳过的逻辑，应改造成逐文件粒度统一判断。

## 12. base package 推导策略

给定 `moduleRootDir` 后，按以下顺序推导：

1. 定位 `src/main/java`
2. 在该目录下查找 module 现有主包结构
3. 优先识别类似 `xbb/ai/erp/module/<moduleCode>` 的候选路径
4. 若存在唯一候选，则采用该包作为 `basePackage`
5. 若不存在候选或候选不唯一，则报错并打印候选清单

本期不要求用户同时显式传入基础包名。

## 13. 控制台输出设计

### 13.1 开始阶段输出

建议打印：

- `moduleRootDir`
- `basePackage`
- `moduleCode`
- `aggregateName`
- `tableName`
- `templateProfile`

### 13.2 结束阶段输出

建议打印：

- 创建目录数
- 生成文件数
- 跳过文件数
- 失败文件数

并打印分组清单：

- `Created directories`
- `Generated files`
- `Skipped existing files`
- `Failed files`

## 14. 异常处理策略

### 14.1 目录异常

- `moduleRootDir` 不存在：直接报错退出
- `src/main/java` 不存在：直接报错退出
- `src/main/resources` 不存在：直接报错退出

### 14.2 包推导异常

- 无法推导唯一基础包：直接报错退出，并打印候选项

### 14.3 文件生成异常

首版建议采用失败即终止策略：

- 任一关键文件渲染或写入失败，立即停止后续生成
- 保留已生成的文件
- 最后打印失败摘要

原因：

- 代码生成不适合悄悄半成功半失败继续推进
- 明确失败点更利于快速修正模板或命名规则

## 15. 推荐实施顺序

1. 给入口补 `moduleRootDir`
2. 引入 `DddGenerationContext`
3. 引入 `DddFilePlan`
4. 引入 `DddGenerationReport`
5. 实现 `DddModuleLayoutPlanner`
6. 改造 `CodeGenerator` 消费 plan
7. 调整 `TemplateRenderer`，按模板类型拆分
8. 接入统一写入与跳过汇总输出

## 16. 验收标准

本期改造完成后，应满足：

- 给定一个现有 module 根目录，能自动补齐缺失的目标 package 目录
- 能按 `module-customer` 当前 DDD 结构把文件落到正确位置
- 已存在目标文件全部跳过，并明确打印跳过清单
- `AdminAppServiceImpl`、`RepositoryImpl`、`Mapper.xml` 等关键骨架能稳定生成
- 同一张表连续执行第二次时，不会覆盖已有文件，输出应以跳过为主
- 输出摘要清晰可读，便于人工核对生成结果

## 17. 本次设计结论

本次采用“保留现有逆向主链路，新增 DDD 输出规划层”的方案。

它不追求一步做成通用模板平台，而是优先解决当前最核心的问题：

- 指定 module 根目录输出
- 对齐 `module-customer` 的真实 DDD 规范
- 自动补目录
- 已有文件跳过
- 最终打印完整生成摘要

如果用户确认进入实施阶段，下一步应基于本设计继续产出实施计划，明确：

- 新增哪些类
- 修改哪些现有类
- 每一步如何验证
- 哪些模板先落必生成集合，哪些留作增强模板
