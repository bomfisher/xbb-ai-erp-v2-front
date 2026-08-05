# Codegen DDD Module Output Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 `xbb-erp-codegen` 能以现有 `module` 项目根目录为输出目标，按 `module-customer`/`module-product` 当前 DDD 结构生成代码，自动补齐缺失目录，跳过已有文件并打印汇总清单。

**Architecture:** 保留 `DbTableCodegenCli` / `CodegenCli` / `ModuleSpec` 主链路，引入一层独立的 DDD 输出规划模型：`DddGenerationContext` 负责聚合运行时输入和包推导，`DddModuleLayoutPlanner` 负责目录与文件规划，`CodeGenerator` 只负责按计划渲染模板和落盘，并输出 `DddGenerationReport`。模板层继续使用 Java 代码内模板，但通过 `TemplateType` 和新的渲染入口把“生成什么”和“怎么渲染”解耦。

**Tech Stack:** `JDK 21`、`Maven`、`JUnit 5`、`Jackson YAML`、`MyBatis-Plus`、ES Module 无关

## Global Constraints

- 对话永远在中文语境下，注释使用中文。
- 后端仓库固定为 `/Users/bomfish/xbb-ai-erp-v2`，前端仓库固定为 `/Users/bomfish/xbb-ai-erp-v2-front`。
- 后端项目架构保持 DDD 领域驱动设计，生成输出必须对齐 `module-customer` / `module-product` 当前已落地的 `admin`、`application`、`domain`、`infrastructure` 主干结构。
- `xbb-erp-codegen` 是逆向工具工程，不纳入打包范围。
- 构建工具固定为 `Maven`，运行时固定为 `JDK 21`，测试框架固定为 `JUnit 5`。
- 所有主动抛出的业务异常使用 `BizException`。
- 直接对接数据库的对象实体必须使用 `PO` 后缀，且生成字段不允许使用布尔值对接数据库，统一改为 `Integer`。
- 系统内对象尾缀保持现有规范：前端入参 `DTO`、接口出参 `VO`、其余中转对象 `Pojo`。
- 本期新增输入是 `module` 项目根目录，不要求用户显式传入 Java 基础包名。
- 目标 `module` 必须已存在 `src/main/java` 与 `src/main/resources`；若缺失任一目录，生成器必须直接报错退出。
- 本期不做已有文件 merge / patch / 覆盖；计划生成但已存在的文件一律跳过，并在最后打印跳过清单。
- 只创建本次实际写入所需的目录，不一次性创建整棵空目录树。
- 控制台最终必须打印 `Created directories`、`Generated files`、`Skipped existing files`、`Failed files` 四类汇总。
- 为了与现有 module 代码契约保持一致，接口层文件命名沿用当前工程实际风格：`ListDTO`、`MainDTO`、`SaveDTO`、`ListItemVO`、`SaveItemVO`、`DetailVO`；查询/保存拆分放在 `application/service/query` 与 `application/service/save` 实现层完成。

---

## File Map

- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationContext.java` — 聚合 `moduleRootDir`、`ModuleSpec`、推导出的 `basePackage`、`templateProfile` 和常用命名。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddFilePlan.java` — 单文件生成计划，定义目标路径、模板类型、包名、类名、是否允许跳过。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationReport.java` — 记录目录创建、文件生成、文件跳过、文件失败结果，并负责最终控制台摘要。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddModuleLayoutPlanner.java` — 基于 `DddGenerationContext` 推导包根、目录集合和全部待生成文件。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateType.java` — 模板类型枚举，替代“路径槽位决定模板”的旧思路。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateRenderer.java` — 新增 `render(TemplateType, DddGenerationContext)` 入口，并补齐查询/保存拆分服务、校验器、查询 `Pojo` 等模板。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/CodeGenerator.java` — 从旧的 `PathResolver + writeString` 直写模式，改为消费 `DddFilePlan` 并返回 `DddGenerationReport`。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java` — `dry-run` / `generate` 接口改为显式接收 `moduleRootDir`。
- `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java` — 手动逆向入口改为基于 `moduleRootDir` 规划并执行生成，移除只看 `Mapper.xml` 的单点跳过策略。
- `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/DddModuleLayoutPlannerTest.java` — 覆盖基础包推导、目录规划、完整文件清单、目录缺失报错。
- `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/TemplateRendererTest.java` — 覆盖新模板输出的关键 package、类名和方法签名。
- `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java` — 改造并扩充为覆盖报告输出、跳过已有文件、端到端生成到指定 module 根目录。

### Task 1: 建立 DDD 规划模型与基础包推导

**Files:**
- Create: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationContext.java`
- Create: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddFilePlan.java`
- Create: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationReport.java`
- Create: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddModuleLayoutPlanner.java`
- Test: `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/DddModuleLayoutPlannerTest.java`

**Interfaces:**
- Consumes: `xbb.ai.erp.codegen.spec.ModuleSpec`
- Produces:
  - `DddGenerationContext DddGenerationContext.create(Path moduleRootDir, ModuleSpec moduleSpec, String templateProfile)`
  - `List<DddFilePlan> DddModuleLayoutPlanner.plan(DddGenerationContext context) throws IOException`
  - `String DddGenerationContext.basePackage()`
  - `Path DddGenerationContext.mapperXmlDir()`
  - `boolean DddFilePlan.skipIfExists()`

- [ ] **Step 1: 先写失败测试，锁定包推导、目录校验和完整文件规划**

`xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/DddModuleLayoutPlannerTest.java`

```java
package xbb.ai.erp.codegen;

import org.junit.jupiter.api.Test;
import xbb.ai.erp.codegen.generator.DddFilePlan;
import xbb.ai.erp.codegen.generator.DddGenerationContext;
import xbb.ai.erp.codegen.generator.DddModuleLayoutPlanner;
import xbb.ai.erp.codegen.spec.ModuleSpec;
import xbb.ai.erp.codegen.spec.ModuleSpecLoader;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DddModuleLayoutPlannerTest {

    @Test
    void should_plan_files_against_existing_module_root() throws Exception {
        ModuleSpec moduleSpec = new ModuleSpecLoader().load(Path.of("src/main/resources/examples/customer-module.yaml"));
        Path moduleRoot = Files.createTempDirectory("xbb-module-customer-");
        Files.createDirectories(moduleRoot.resolve("src/main/java/xbb/ai/erp/module/customer"));
        Files.createDirectories(moduleRoot.resolve("src/main/resources"));

        DddGenerationContext context = DddGenerationContext.create(moduleRoot, moduleSpec, "full");
        List<DddFilePlan> plans = new DddModuleLayoutPlanner().plan(context);

        assertEquals("xbb.ai.erp.module.customer", context.basePackage());
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("admin/CustomerAdminController.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("admin/dto/CustomerListDTO.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("application/service/query/CustomerQueryAppServiceImpl.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("application/service/save/CustomerSaveAppServiceImpl.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("application/validator/CustomerValidator.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("domain/pojo/CustomerQueryPojo.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("infrastructure/persistence/repository/ConditionMapHelper.java")));
        assertTrue(plans.stream().anyMatch(plan -> plan.targetPath().endsWith("src/main/resources/mapper/customer/CustomerMapper.xml")));
    }

    @Test
    void should_fail_when_module_root_is_missing_java_or_resources() throws Exception {
        ModuleSpec moduleSpec = new ModuleSpecLoader().load(Path.of("src/main/resources/examples/customer-module.yaml"));
        Path moduleRoot = Files.createTempDirectory("xbb-module-invalid-");
        Files.createDirectories(moduleRoot.resolve("src/main/java/xbb/ai/erp/module/customer"));

        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> DddGenerationContext.create(moduleRoot, moduleSpec, "full")
        );

        assertTrue(exception.getMessage().contains("src/main/resources"));
    }
}
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=DddModuleLayoutPlannerTest test`
Expected: `BUILD FAILURE`，报错指向 `DddGenerationContext` / `DddModuleLayoutPlanner` 尚不存在。

- [ ] **Step 3: 写最小规划模型与基础包推导实现**

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationContext.java`

```java
package xbb.ai.erp.codegen.generator;

import xbb.ai.erp.codegen.spec.ModuleSpec;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

public record DddGenerationContext(
    Path moduleRootDir,
    Path javaSourceRoot,
    Path resourceRoot,
    String basePackage,
    ModuleSpec moduleSpec,
    String templateProfile
) {

    public static DddGenerationContext create(Path moduleRootDir, ModuleSpec moduleSpec, String templateProfile) throws IOException {
        Path javaSourceRoot = moduleRootDir.resolve("src/main/java");
        Path resourceRoot = moduleRootDir.resolve("src/main/resources");
        if (!Files.isDirectory(javaSourceRoot)) {
            throw new IllegalArgumentException("module root 缺少 src/main/java: " + moduleRootDir.toAbsolutePath());
        }
        if (!Files.isDirectory(resourceRoot)) {
            throw new IllegalArgumentException("module root 缺少 src/main/resources: " + moduleRootDir.toAbsolutePath());
        }
        return new DddGenerationContext(moduleRootDir, javaSourceRoot, resourceRoot, inferBasePackage(javaSourceRoot, moduleSpec.getModuleCode()), moduleSpec, templateProfile);
    }

    private static String inferBasePackage(Path javaSourceRoot, String moduleCode) throws IOException {
        try (Stream<Path> pathStream = Files.walk(javaSourceRoot)) {
            List<Path> candidates = pathStream
                .filter(Files::isDirectory)
                .filter(path -> path.endsWith(Path.of("xbb/ai/erp/module", moduleCode)))
                .sorted(Comparator.naturalOrder())
                .toList();
            if (candidates.size() != 1) {
                throw new IllegalArgumentException("无法唯一推导基础包，候选数量=" + candidates.size() + ", sourceRoot=" + javaSourceRoot.toAbsolutePath());
            }
            return javaSourceRoot.relativize(candidates.get(0)).toString().replace('/', '.');
        }
    }

    public String aggregateName() {
        return moduleSpec.getAggregate().getAggregateName();
    }

    public String moduleCodeLower() {
        return moduleSpec.getModuleCode().toLowerCase();
    }

    public Path mapperXmlDir() {
        return resourceRoot.resolve("mapper").resolve(moduleCodeLower());
    }
}
```

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddFilePlan.java`

```java
package xbb.ai.erp.codegen.generator;

import xbb.ai.erp.codegen.template.TemplateType;

import java.nio.file.Path;

public record DddFilePlan(
    Path targetPath,
    String packageName,
    String className,
    TemplateType templateType,
    boolean skipIfExists
) {
}
```

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationReport.java`

```java
package xbb.ai.erp.codegen.generator;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

public class DddGenerationReport {

    private final List<Path> createdDirectories = new ArrayList<>();
    private final List<Path> generatedFiles = new ArrayList<>();
    private final List<Path> skippedFiles = new ArrayList<>();
    private final List<Path> failedFiles = new ArrayList<>();

    public void addCreatedDirectory(Path path) {
        createdDirectories.add(path);
    }

    public void addGeneratedFile(Path path) {
        generatedFiles.add(path);
    }

    public void addSkippedFile(Path path) {
        skippedFiles.add(path);
    }

    public void addFailedFile(Path path) {
        failedFiles.add(path);
    }

    public List<Path> createdDirectories() {
        return createdDirectories;
    }

    public List<Path> generatedFiles() {
        return generatedFiles;
    }

    public List<Path> skippedFiles() {
        return skippedFiles;
    }

    public List<Path> failedFiles() {
        return failedFiles;
    }
}
```

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddModuleLayoutPlanner.java`

```java
package xbb.ai.erp.codegen.generator;

import xbb.ai.erp.codegen.template.TemplateType;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

public class DddModuleLayoutPlanner {

    public List<DddFilePlan> plan(DddGenerationContext context) {
        String basePackagePath = context.basePackage().replace('.', '/');
        String aggregateName = context.aggregateName();
        List<DddFilePlan> plans = new ArrayList<>();

        plans.add(planJava(context, basePackagePath, "admin", aggregateName + "AdminController.java", TemplateType.ADMIN_CONTROLLER));
        plans.add(planJava(context, basePackagePath, "admin/dto", aggregateName + "ListDTO.java", TemplateType.ADMIN_LIST_DTO));
        plans.add(planJava(context, basePackagePath, "admin/dto", aggregateName + "MainDTO.java", TemplateType.ADMIN_MAIN_DTO));
        plans.add(planJava(context, basePackagePath, "admin/dto", aggregateName + "SaveDTO.java", TemplateType.ADMIN_SAVE_DTO));
        plans.add(planJava(context, basePackagePath, "admin/vo", aggregateName + "ListItemVO.java", TemplateType.ADMIN_LIST_ITEM_VO));
        plans.add(planJava(context, basePackagePath, "admin/vo", aggregateName + "SaveItemVO.java", TemplateType.ADMIN_SAVE_ITEM_VO));
        plans.add(planJava(context, basePackagePath, "admin/vo", aggregateName + "DetailVO.java", TemplateType.ADMIN_DETAIL_VO));
        plans.add(planJava(context, basePackagePath, "application/service", aggregateName + "AdminAppService.java", TemplateType.APP_SERVICE));
        plans.add(planJava(context, basePackagePath, "application/service/impl", aggregateName + "AdminAppServiceImpl.java", TemplateType.APP_SERVICE_IMPL));
        plans.add(planJava(context, basePackagePath, "application/service/query", aggregateName + "QueryAppServiceImpl.java", TemplateType.APP_QUERY_SERVICE_IMPL));
        plans.add(planJava(context, basePackagePath, "application/service/save", aggregateName + "SaveAppServiceImpl.java", TemplateType.APP_SAVE_SERVICE_IMPL));
        plans.add(planJava(context, basePackagePath, "application/assembler", aggregateName + "AdminAssembler.java", TemplateType.APP_ASSEMBLER));
        plans.add(planJava(context, basePackagePath, "application/validator", aggregateName + "Validator.java", TemplateType.APP_VALIDATOR));
        plans.add(planJava(context, basePackagePath, "application/pojo", aggregateName + "QueryPojo.java", TemplateType.APP_QUERY_POJO));
        plans.add(planJava(context, basePackagePath, "domain/model", aggregateName + ".java", TemplateType.DOMAIN_MODEL));
        plans.add(planJava(context, basePackagePath, "domain/repository", aggregateName + "Repository.java", TemplateType.DOMAIN_REPOSITORY));
        plans.add(planJava(context, basePackagePath, "domain/pojo", aggregateName + "QueryPojo.java", TemplateType.DOMAIN_QUERY_POJO));
        plans.add(planJava(context, basePackagePath, "infrastructure/persistence/po", aggregateName + "PO.java", TemplateType.PERSISTENCE_PO));
        plans.add(planJava(context, basePackagePath, "infrastructure/persistence/mapper", aggregateName + "Mapper.java", TemplateType.PERSISTENCE_MAPPER));
        plans.add(planJava(context, basePackagePath, "infrastructure/persistence/convertor", aggregateName + "Convertor.java", TemplateType.PERSISTENCE_CONVERTOR));
        plans.add(planJava(context, basePackagePath, "infrastructure/persistence/repository", aggregateName + "RepositoryImpl.java", TemplateType.PERSISTENCE_REPOSITORY_IMPL));
        plans.add(planJava(context, basePackagePath, "infrastructure/persistence/repository", "ConditionMapHelper.java", TemplateType.PERSISTENCE_CONDITION_MAP_HELPER));
        plans.add(new DddFilePlan(context.mapperXmlDir().resolve(aggregateName + "Mapper.xml"), "", aggregateName + "Mapper.xml", TemplateType.MAPPER_XML, true));
        return plans;
    }

    private DddFilePlan planJava(DddGenerationContext context, String basePackagePath, String relativeDir, String fileName, TemplateType templateType) {
        Path targetPath = context.javaSourceRoot().resolve(basePackagePath).resolve(relativeDir).resolve(fileName);
        String packageName = context.basePackage() + "." + relativeDir.replace('/', '.');
        String className = fileName.endsWith(".java") ? fileName.substring(0, fileName.length() - 5) : fileName;
        return new DddFilePlan(targetPath, packageName, className, templateType, true);
    }
}
```

- [ ] **Step 4: 运行测试，确认规划模型通过**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=DddModuleLayoutPlannerTest test`
Expected: `BUILD SUCCESS`

- [ ] **Step 5: 提交这一批规划模型改动**

```bash
git -C /Users/bomfish/xbb-ai-erp-v2 add \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationContext.java \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddFilePlan.java \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddGenerationReport.java \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/DddModuleLayoutPlanner.java \
  xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/DddModuleLayoutPlannerTest.java

git -C /Users/bomfish/xbb-ai-erp-v2 commit -m "$(cat <<'EOF'
【feat】新增codegen DDD输出规划模型
EOF
)"
```

### Task 2: 抽出模板类型并补齐 DDD 套件模板

**Files:**
- Create: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateType.java`
- Modify: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateRenderer.java`
- Test: `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/TemplateRendererTest.java`

**Interfaces:**
- Consumes: `DddGenerationContext`、`TemplateType`
- Produces:
  - `String TemplateRenderer.render(TemplateType templateType, DddGenerationContext context)`
  - `TemplateType.APP_QUERY_SERVICE_IMPL`
  - `TemplateType.APP_SAVE_SERVICE_IMPL`
  - `TemplateType.APP_VALIDATOR`
  - `TemplateType.DOMAIN_QUERY_POJO`
  - `TemplateType.PERSISTENCE_CONDITION_MAP_HELPER`

- [ ] **Step 1: 先写失败测试，锁定关键模板输出内容**

`xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/TemplateRendererTest.java`

```java
package xbb.ai.erp.codegen;

import org.junit.jupiter.api.Test;
import xbb.ai.erp.codegen.generator.DddGenerationContext;
import xbb.ai.erp.codegen.spec.ModuleSpec;
import xbb.ai.erp.codegen.spec.ModuleSpecLoader;
import xbb.ai.erp.codegen.template.TemplateRenderer;
import xbb.ai.erp.codegen.template.TemplateType;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class TemplateRendererTest {

    @Test
    void should_render_split_service_and_validator_templates() throws Exception {
        ModuleSpec moduleSpec = new ModuleSpecLoader().load(Path.of("src/main/resources/examples/purchase/purchase-request.yaml"));
        Path moduleRoot = Files.createTempDirectory("xbb-render-purchase-");
        Files.createDirectories(moduleRoot.resolve("src/main/java/xbb/ai/erp/module/purchase"));
        Files.createDirectories(moduleRoot.resolve("src/main/resources"));
        DddGenerationContext context = DddGenerationContext.create(moduleRoot, moduleSpec, "full");
        TemplateRenderer renderer = new TemplateRenderer();

        String queryService = renderer.render(TemplateType.APP_QUERY_SERVICE_IMPL, context);
        String saveService = renderer.render(TemplateType.APP_SAVE_SERVICE_IMPL, context);
        String validator = renderer.render(TemplateType.APP_VALIDATOR, context);
        String xml = renderer.render(TemplateType.MAPPER_XML, context);

        assertTrue(queryService.contains("package xbb.ai.erp.module.purchase.application.service.query;"));
        assertTrue(queryService.contains("public class PurchaseRequestQueryAppServiceImpl"));
        assertTrue(saveService.contains("package xbb.ai.erp.module.purchase.application.service.save;"));
        assertTrue(saveService.contains("public class PurchaseRequestSaveAppServiceImpl"));
        assertTrue(validator.contains("package xbb.ai.erp.module.purchase.application.validator;"));
        assertTrue(validator.contains("public final class PurchaseRequestValidator"));
        assertTrue(xml.contains("<mapper namespace=\"xbb.ai.erp.module.purchase.infrastructure.persistence.mapper.PurchaseRequestMapper\">"));
    }
}
```

- [ ] **Step 2: 运行测试，确认模板入口尚不存在**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=TemplateRendererTest test`
Expected: `BUILD FAILURE`，报错指向 `TemplateType` 或 `TemplateRenderer.render(...)` 未定义。

- [ ] **Step 3: 写最小模板枚举与统一渲染入口实现**

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateType.java`

```java
package xbb.ai.erp.codegen.template;

public enum TemplateType {
    ADMIN_CONTROLLER,
    ADMIN_LIST_DTO,
    ADMIN_MAIN_DTO,
    ADMIN_SAVE_DTO,
    ADMIN_LIST_ITEM_VO,
    ADMIN_SAVE_ITEM_VO,
    ADMIN_DETAIL_VO,
    APP_SERVICE,
    APP_SERVICE_IMPL,
    APP_QUERY_SERVICE_IMPL,
    APP_SAVE_SERVICE_IMPL,
    APP_ASSEMBLER,
    APP_VALIDATOR,
    APP_QUERY_POJO,
    DOMAIN_MODEL,
    DOMAIN_REPOSITORY,
    DOMAIN_QUERY_POJO,
    PERSISTENCE_PO,
    PERSISTENCE_MAPPER,
    PERSISTENCE_CONVERTOR,
    PERSISTENCE_REPOSITORY_IMPL,
    PERSISTENCE_CONDITION_MAP_HELPER,
    MAPPER_XML
}
```

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateRenderer.java`

```java
public String render(TemplateType templateType, DddGenerationContext context) {
    return switch (templateType) {
        case ADMIN_CONTROLLER -> renderAdminController(context.moduleSpec());
        case ADMIN_LIST_DTO -> renderListDTO(context.moduleSpec());
        case ADMIN_MAIN_DTO -> renderMainDTO(context.moduleSpec());
        case ADMIN_SAVE_DTO -> renderSaveDTO(context.moduleSpec());
        case ADMIN_LIST_ITEM_VO -> renderListItemVO(context.moduleSpec());
        case ADMIN_SAVE_ITEM_VO -> renderSaveItemVO(context.moduleSpec());
        case ADMIN_DETAIL_VO -> renderDetailVO(context.moduleSpec());
        case APP_SERVICE -> renderAppService(context.moduleSpec());
        case APP_SERVICE_IMPL -> renderAppServiceImpl(context.moduleSpec());
        case APP_QUERY_SERVICE_IMPL -> renderQueryAppServiceImpl(context.moduleSpec());
        case APP_SAVE_SERVICE_IMPL -> renderSaveAppServiceImpl(context.moduleSpec());
        case APP_ASSEMBLER -> renderAdminAssembler(context.moduleSpec());
        case APP_VALIDATOR -> renderValidator(context.moduleSpec());
        case APP_QUERY_POJO -> renderApplicationQueryPojo(context.moduleSpec());
        case DOMAIN_MODEL -> renderDomainModel(context.moduleSpec());
        case DOMAIN_REPOSITORY -> renderRepository(context.moduleSpec());
        case DOMAIN_QUERY_POJO -> renderDomainQueryPojo(context.moduleSpec());
        case PERSISTENCE_PO -> renderPO(context.moduleSpec());
        case PERSISTENCE_MAPPER -> renderMapper(context.moduleSpec());
        case PERSISTENCE_CONVERTOR -> renderConvertor(context.moduleSpec());
        case PERSISTENCE_REPOSITORY_IMPL -> renderRepositoryImpl(context.moduleSpec());
        case PERSISTENCE_CONDITION_MAP_HELPER -> renderConditionMapHelper(context.moduleSpec());
        case MAPPER_XML -> renderMapperXml(context.moduleSpec());
    };
}
```

```java
public String renderQueryAppServiceImpl(ModuleSpec moduleSpec) {
    String aggregateName = aggregateName(moduleSpec);
    String variableName = lowerCamel(aggregateName);
    String packageName = moduleSpec.getPackageBase() + ".application.service.query";
    return "package " + packageName + ";\n\n"
        + "import org.springframework.stereotype.Service;\n"
        + "import xbb.ai.erp.base.common.dto.BaseDTO;\n"
        + "import xbb.ai.erp.base.common.dto.IdBaseDTO;\n"
        + "import xbb.ai.erp.base.common.vo.ListBaseVO;\n"
        + "import xbb.ai.erp.base.common.vo.SaveItemVO;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.dto." + aggregateName + "ListDTO;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.vo." + aggregateName + "DetailVO;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.vo." + aggregateName + "ListItemVO;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.vo." + aggregateName + "SaveItemVO;\n"
        + "import " + moduleSpec.getPackageBase() + ".application.assembler." + aggregateName + "AdminAssembler;\n"
        + "import " + moduleSpec.getPackageBase() + ".domain.model." + aggregateName + ";\n"
        + "import " + moduleSpec.getPackageBase() + ".domain.repository." + aggregateName + "Repository;\n\n"
        + "import java.util.HashMap;\n"
        + "import java.util.List;\n"
        + "import java.util.Map;\n\n"
        + "@Service\n"
        + "public class " + aggregateName + "QueryAppServiceImpl {\n\n"
        + "    private final " + aggregateName + "Repository " + variableName + "Repository;\n\n"
        + "    public " + aggregateName + "QueryAppServiceImpl(" + aggregateName + "Repository " + variableName + "Repository) {\n"
        + "        this." + variableName + "Repository = " + variableName + "Repository;\n"
        + "    }\n\n"
        + "    public ListBaseVO<" + aggregateName + "ListItemVO> list(" + aggregateName + "ListDTO dto) {\n"
        + "        Map<String, Object> conditionMap = new HashMap<>();\n"
        + renderConditionMapLines(moduleSpec.getAggregate().getFields())
        + "        conditionMap.put(\"pageNum\", dto.getPageNum());\n"
        + "        conditionMap.put(\"pageSize\", dto.getPageSize());\n"
        + "        List<" + aggregateName + "> list = " + variableName + "Repository.findByCondition(conditionMap);\n"
        + "        Long total = " + variableName + "Repository.count(conditionMap);\n"
        + "        ListBaseVO<" + aggregateName + "ListItemVO> vo = new ListBaseVO<>();\n"
        + "        vo.setList(list.stream().map(" + aggregateName + "AdminAssembler::toListItemVO).toList());\n"
        + "        vo.setPageHelper(new ListBaseVO.PageHelper(dto.getPageNum() == null ? 1 : dto.getPageNum(), total == null ? 0 : total.intValue()));\n"
        + "        return vo;\n"
        + "    }\n\n"
        + "    public SaveItemVO<" + aggregateName + "SaveItemVO> addItem(BaseDTO dto) {\n"
        + "        SaveItemVO<" + aggregateName + "SaveItemVO> vo = new SaveItemVO<>();\n"
        + "        vo.setData(" + aggregateName + "AdminAssembler.buildEmptySaveItemVO());\n"
        + "        return vo;\n"
        + "    }\n\n"
        + "    public SaveItemVO<" + aggregateName + "SaveItemVO> updateItem(IdBaseDTO dto) {\n"
        + "        SaveItemVO<" + aggregateName + "SaveItemVO> vo = new SaveItemVO<>();\n"
        + "        vo.setData(" + aggregateName + "AdminAssembler.toSaveItemVO(" + variableName + "Repository.findById(dto.getCorpid(), dto.getId())));\n"
        + "        return vo;\n"
        + "    }\n\n"
        + "    public " + aggregateName + "DetailVO detail(IdBaseDTO dto) {\n"
        + "        return " + aggregateName + "AdminAssembler.toDetailVO(" + aggregateName + "AdminAssembler.toSaveItemVO(" + variableName + "Repository.findById(dto.getCorpid(), dto.getId())));\n"
        + "    }\n"
        + "}\n";
}
```

```java
public String renderSaveAppServiceImpl(ModuleSpec moduleSpec) {
    String aggregateName = aggregateName(moduleSpec);
    String variableName = lowerCamel(aggregateName);
    String packageName = moduleSpec.getPackageBase() + ".application.service.save";
    return "package " + packageName + ";\n\n"
        + "import org.springframework.stereotype.Service;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.dto." + aggregateName + "SaveDTO;\n"
        + "import " + moduleSpec.getPackageBase() + ".application.assembler." + aggregateName + "AdminAssembler;\n"
        + "import " + moduleSpec.getPackageBase() + ".application.validator." + aggregateName + "Validator;\n"
        + "import " + moduleSpec.getPackageBase() + ".domain.model." + aggregateName + ";\n"
        + "import " + moduleSpec.getPackageBase() + ".domain.repository." + aggregateName + "Repository;\n\n"
        + "@Service\n"
        + "public class " + aggregateName + "SaveAppServiceImpl {\n\n"
        + "    private final " + aggregateName + "Repository " + variableName + "Repository;\n\n"
        + "    public " + aggregateName + "SaveAppServiceImpl(" + aggregateName + "Repository " + variableName + "Repository) {\n"
        + "        this." + variableName + "Repository = " + variableName + "Repository;\n"
        + "    }\n\n"
        + "    public Long save(" + aggregateName + "SaveDTO dto) {\n"
        + "        " + aggregateName + "Validator.validateSave(dto);\n"
        + "        " + aggregateName + " entity = " + aggregateName + "AdminAssembler.to" + aggregateName + "(dto);\n"
        + "        if (entity.getId() == null) {\n"
        + "            " + variableName + "Repository.insert(entity);\n"
        + "        } else {\n"
        + "            " + variableName + "Repository.update(entity);\n"
        + "        }\n"
        + "        return entity.getId();\n"
        + "    }\n"
        + "}\n";
}
```

```java
public String renderValidator(ModuleSpec moduleSpec) {
    String aggregateName = aggregateName(moduleSpec);
    String packageName = moduleSpec.getPackageBase() + ".application.validator";
    return "package " + packageName + ";\n\n"
        + "import xbb.ai.erp.base.common.exception.BizException;\n"
        + "import " + moduleSpec.getPackageBase() + ".admin.dto." + aggregateName + "SaveDTO;\n\n"
        + "public final class " + aggregateName + "Validator {\n\n"
        + "    private " + aggregateName + "Validator() {\n"
        + "    }\n\n"
        + "    public static void validateSave(" + aggregateName + "SaveDTO dto) {\n"
        + "        if (dto == null) {\n"
        + "            throw new BizException(\"save dto不能为空\");\n"
        + "        }\n"
        + "        if (dto.getMain() == null) {\n"
        + "            throw new BizException(\"main不能为空\");\n"
        + "        }\n"
        + "    }\n"
        + "}\n";
}
```

- [ ] **Step 4: 运行模板测试，确认新增模板可以稳定输出**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=TemplateRendererTest test`
Expected: `BUILD SUCCESS`

- [ ] **Step 5: 提交模板分层改动**

```bash
git -C /Users/bomfish/xbb-ai-erp-v2 add \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateType.java \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/template/TemplateRenderer.java \
  xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/TemplateRendererTest.java

git -C /Users/bomfish/xbb-ai-erp-v2 commit -m "$(cat <<'EOF'
【feat】拆分codegen模板类型与DDD套件模板
EOF
)"
```

### Task 3: 改造 CodeGenerator 为按计划写文件并输出报告

**Files:**
- Modify: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/CodeGenerator.java`
- Modify: `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java`

**Interfaces:**
- Consumes: `DddGenerationContext`、`List<DddFilePlan>`、`TemplateRenderer`
- Produces:
  - `DddGenerationReport CodeGenerator.generate(DddGenerationContext context, List<DddFilePlan> plans) throws IOException`
  - `Map<String, String> CodeGenerator.dryRun(List<DddFilePlan> plans)`

- [ ] **Step 1: 先写失败测试，锁定目录创建、已存在文件跳过和报告输出**

在 `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java` 追加：

```java
@Test
void should_generate_into_existing_module_root_and_report_skips() throws Exception {
    ModuleSpec moduleSpec = new ModuleSpecLoader().load(Path.of("src/main/resources/examples/purchase/purchase-request.yaml"));
    Path moduleRoot = Files.createTempDirectory("xbb-codegen-module-root-");
    Files.createDirectories(moduleRoot.resolve("src/main/java/xbb/ai/erp/module/purchase"));
    Files.createDirectories(moduleRoot.resolve("src/main/resources/mapper/purchase"));
    Path existingController = moduleRoot.resolve("src/main/java/xbb/ai/erp/module/purchase/admin/PurchaseRequestAdminController.java");
    Files.createDirectories(existingController.getParent());
    Files.writeString(existingController, "existing");

    DddGenerationContext context = DddGenerationContext.create(moduleRoot, moduleSpec, "full");
    List<DddFilePlan> plans = new DddModuleLayoutPlanner().plan(context);

    DddGenerationReport report = new CodeGenerator().generate(context, plans);

    assertTrue(report.createdDirectories().stream().anyMatch(path -> path.endsWith(Path.of("application/service/query"))));
    assertTrue(report.generatedFiles().stream().anyMatch(path -> path.endsWith(Path.of("application/service/query/PurchaseRequestQueryAppServiceImpl.java"))));
    assertTrue(report.skippedFiles().contains(existingController));
    assertEquals("existing", Files.readString(existingController));
}
```

- [ ] **Step 2: 运行测试，确认旧的 `CodeGenerator` 接口不满足新行为**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=CodeGeneratorTest test`
Expected: `BUILD FAILURE`，报错指向 `generate(DddGenerationContext, List<DddFilePlan>)` 不存在，或报告对象缺失。

- [ ] **Step 3: 写最小实现，让生成器只按 plan 渲染和写入**

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/CodeGenerator.java`

```java
package xbb.ai.erp.codegen.generator;

import xbb.ai.erp.codegen.template.TemplateRenderer;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class CodeGenerator {

    private final TemplateRenderer templateRenderer = new TemplateRenderer();

    public Map<String, String> dryRun(List<DddFilePlan> plans) {
        Map<String, String> pathMap = new LinkedHashMap<>();
        for (DddFilePlan plan : plans) {
            pathMap.put(plan.templateType().name(), plan.targetPath().toString());
        }
        return pathMap;
    }

    public DddGenerationReport generate(DddGenerationContext context, List<DddFilePlan> plans) throws IOException {
        DddGenerationReport report = new DddGenerationReport();
        for (DddFilePlan plan : plans) {
            try {
                write(plan, context, report);
            } catch (IOException exception) {
                report.addFailedFile(plan.targetPath());
                throw exception;
            }
        }
        return report;
    }

    private void write(DddFilePlan plan, DddGenerationContext context, DddGenerationReport report) throws IOException {
        Path parent = plan.targetPath().getParent();
        if (parent != null && Files.notExists(parent)) {
            Files.createDirectories(parent);
            report.addCreatedDirectory(parent);
        }
        if (plan.skipIfExists() && Files.exists(plan.targetPath())) {
            report.addSkippedFile(plan.targetPath());
            return;
        }
        String content = templateRenderer.render(plan.templateType(), context);
        Files.writeString(plan.targetPath(), content, StandardCharsets.UTF_8);
        report.addGeneratedFile(plan.targetPath());
    }
}
```

同时把旧的 `PathResolver` / `PathStrategySpec` 驱动测试改为通过 `DddModuleLayoutPlanner` 组装 `plans` 再断言 `dryRun()` 结果；保留断言内容，但改成针对 `Path.of(...).toString()` 的真实 module 根目录路径。

- [ ] **Step 4: 运行 `CodeGeneratorTest`，确认报告与跳过策略通过**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=CodeGeneratorTest test`
Expected: `BUILD SUCCESS`

- [ ] **Step 5: 提交生成器重构改动**

```bash
git -C /Users/bomfish/xbb-ai-erp-v2 add \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/generator/CodeGenerator.java \
  xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java

git -C /Users/bomfish/xbb-ai-erp-v2 commit -m "$(cat <<'EOF'
【feat】重构codegen生成器为按计划输出
EOF
)"
```

### Task 4: 接通 CLI 输入、控制台摘要与端到端验证

**Files:**
- Modify: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java`
- Modify: `xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java`
- Modify: `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java`

**Interfaces:**
- Consumes: `DddGenerationContext`、`DddModuleLayoutPlanner`、`CodeGenerator`
- Produces:
  - `CodegenCli generate <spec.yaml> <moduleRootDir>`
  - `CodegenCli dry-run <spec.yaml> <moduleRootDir>`
  - `DbTableCodegenCli.generateToModuleRoot(Path moduleRootDir, ModuleSpec moduleSpec, CodeGenerator codeGenerator)`

- [ ] **Step 1: 先写失败测试，锁定新的 CLI/控制台行为**

在 `xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java` 追加：

```java
@Test
void should_print_generation_summary_for_module_root_mode() throws Exception {
    ModuleSpec moduleSpec = new ModuleSpecLoader().load(Path.of("src/main/resources/examples/customer-module.yaml"));
    Path moduleRoot = Files.createTempDirectory("xbb-codegen-summary-");
    Files.createDirectories(moduleRoot.resolve("src/main/java/xbb/ai/erp/module/customer"));
    Files.createDirectories(moduleRoot.resolve("src/main/resources"));

    ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
    PrintStream originalOut = System.out;
    try {
        System.setOut(new PrintStream(byteArrayOutputStream, true, StandardCharsets.UTF_8));
        boolean generated = DbTableCodegenCli.generateToModuleRoot(moduleRoot, moduleSpec, new CodeGenerator());
        assertTrue(generated);
    } finally {
        System.setOut(originalOut);
    }

    String console = byteArrayOutputStream.toString(StandardCharsets.UTF_8);
    assertTrue(console.contains("Created directories"));
    assertTrue(console.contains("Generated files"));
    assertTrue(console.contains("Skipped existing files"));
}
```

- [ ] **Step 2: 运行测试，确认 CLI 还没有新入口**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen -Dtest=CodeGeneratorTest test`
Expected: `BUILD FAILURE`，报错指向 `generateToModuleRoot(...)` 或新输出文案尚不存在。

- [ ] **Step 3: 写最小 CLI 接线与控制台摘要实现**

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java`

```java
public static void main(String[] args) throws Exception {
    if (args.length < 3) {
        printUsage();
        return;
    }
    String command = args[0];
    Path specPath = Path.of(args[1]);
    Path moduleRootDir = Path.of(args[2]);
    ModuleSpec moduleSpec = new ModuleSpecLoader().load(specPath);
    new SpecValidator().validate(moduleSpec);

    DddGenerationContext context = DddGenerationContext.create(moduleRootDir, moduleSpec, "full");
    List<DddFilePlan> plans = new DddModuleLayoutPlanner().plan(context);
    CodeGenerator codeGenerator = new CodeGenerator();
    if ("dry-run".equals(command)) {
        System.out.println(new TemplateRenderer().renderDryRun(codeGenerator.dryRun(plans)));
        return;
    }
    if ("generate".equals(command)) {
        DddGenerationReport report = codeGenerator.generate(context, plans);
        printReport(context, report);
        return;
    }
    printUsage();
}
```

```java
private static void printUsage() {
    System.out.println("用法:");
    System.out.println("  java -jar xbb-erp-codegen.jar dry-run <spec.yaml> <moduleRootDir>");
    System.out.println("  java -jar xbb-erp-codegen.jar generate <spec.yaml> <moduleRootDir>");
}
```

`xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java`

```java
private static final Path MODULE_ROOT_DIR = Path.of("../xbb-erp-module-demo");
```

```java
public static boolean generateToModuleRoot(Path moduleRootDir, ModuleSpec moduleSpec, CodeGenerator codeGenerator) throws Exception {
    DddGenerationContext context = DddGenerationContext.create(moduleRootDir, moduleSpec, "full");
    List<DddFilePlan> plans = new DddModuleLayoutPlanner().plan(context);
    DddGenerationReport report = codeGenerator.generate(context, plans);
    printReport(context, report);
    return !report.generatedFiles().isEmpty();
}
```

```java
private static void printReport(DddGenerationContext context, DddGenerationReport report) {
    System.out.println("moduleRootDir=" + context.moduleRootDir().toAbsolutePath());
    System.out.println("basePackage=" + context.basePackage());
    System.out.println("aggregateName=" + context.aggregateName());
    System.out.println("Created directories");
    report.createdDirectories().forEach(path -> System.out.println("  + " + path.toAbsolutePath()));
    System.out.println("Generated files");
    report.generatedFiles().forEach(path -> System.out.println("  + " + path.toAbsolutePath()));
    System.out.println("Skipped existing files");
    report.skippedFiles().forEach(path -> System.out.println("  - " + path.toAbsolutePath()));
    System.out.println("Failed files");
    report.failedFiles().forEach(path -> System.out.println("  ! " + path.toAbsolutePath()));
}
```

同时把 `main()` 中原先调用 `generateIfMapperXmlMissing(...)` 的位置替换为 `generateToModuleRoot(MODULE_ROOT_DIR, moduleSpec, codeGenerator)`，并删除只看 `Mapper.xml` 的旧逻辑。

- [ ] **Step 4: 跑单测和模块级回归，确认链路可用**

Run: `cd /Users/bomfish/xbb-ai-erp-v2 && mvn -pl xbb-erp-codegen test`
Expected: `BUILD SUCCESS`

然后运行一次 dry-run 验证新入口：

Run: `cd /Users/bomfish/xbb-ai-erp-v2/xbb-erp-codegen && mvn -q exec:java -Dexec.mainClass=xbb.ai.erp.codegen.cli.CodegenCli -Dexec.args="dry-run src/main/resources/examples/customer-module.yaml /Users/bomfish/xbb-ai-erp-v2/xbb-erp-module-customer"`
Expected: 控制台打印 `ADMIN_CONTROLLER`、`APP_QUERY_SERVICE_IMPL`、`APP_SAVE_SERVICE_IMPL`、`MAPPER_XML` 等目标文件绝对路径，且都落在指定的 `module` 根目录下。

- [ ] **Step 5: 提交 CLI 和端到端链路改动**

```bash
git -C /Users/bomfish/xbb-ai-erp-v2 add \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/CodegenCli.java \
  xbb-erp-codegen/src/main/java/xbb/ai/erp/codegen/cli/DbTableCodegenCli.java \
  xbb-erp-codegen/src/test/java/xbb/ai/erp/codegen/CodeGeneratorTest.java

git -C /Users/bomfish/xbb-ai-erp-v2 commit -m "$(cat <<'EOF'
【feat】接通codegen module根目录输出入口
EOF
)"
```

## Self-Review Checklist

- `spec` 中的 4 个关键结果——指定 `module` 根目录输出、自动补目录、跳过已有文件、最终汇总输出——分别由 Task 1、Task 3、Task 4 覆盖。
- 没有 `TBD`、`TODO`、`implement later` 这类占位语句。
- 所有 later task 使用的接口都在 earlier task 明确定义：`DddGenerationContext.create(...)`、`DddModuleLayoutPlanner.plan(...)`、`TemplateRenderer.render(...)`、`CodeGenerator.generate(...)`、`DbTableCodegenCli.generateToModuleRoot(...)`。
- 计划里统一沿用现有 module 工程具体命名：`ListDTO`、`MainDTO`、`SaveDTO`、`ListItemVO`、`SaveItemVO`、`DetailVO`，避免在实现阶段同时引入第二套接口层命名。
- `ConditionMapHelper.java` 已纳入 planner 和模板任务，避免 `RepositoryImpl` 生成后引用缺失。

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-31-codegen-ddd-module-output.md`. Two execution options:

**1. Subagent-Driven (recommended)** - 我逐个任务派发新子代理执行，每个任务之间做审查，适合这次跨多个类和测试的改造。

**2. Inline Execution** - 我在当前会话里按计划批次执行，阶段性给你看进度与结果。

**Which approach?**
