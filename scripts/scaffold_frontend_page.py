#!/usr/bin/env python3
"""按页面规格幂等生成或升级 ERP 列表页、路由和页面注册表。"""

import argparse
import re
from pathlib import Path

from page_spec import load_page_spec, required_string


LIST_METADATA_ENDPOINTS = (
    "filter",
    "header",
    "topButton",
    "bottomButton",
    "rowAction",
)


def optional_string(spec: dict[str, object], key: str, default: str) -> str:
    value = spec.get(key)
    return value if isinstance(value, str) and value else default


def component_name(spec: dict[str, object]) -> str:
    return required_string(spec, "componentName")


def api_file_name(spec: dict[str, object]) -> str:
    return f"{required_string(spec, 'feature')}Api.ts"


def draft_mode(spec: dict[str, object]) -> str:
    mode = optional_string(spec, "draftMode", "CREATE_ONLY")
    if mode not in ("CREATE_ONLY", "NONE"):
        raise ValueError("draftMode 仅支持 CREATE_ONLY 或 NONE")
    return mode


def selection_fill_enabled(spec: dict[str, object]) -> bool:
    value = optional_string(spec, "selectionFill", "false")
    if value not in ("true", "false"):
        raise ValueError("selectionFill 仅支持 true 或 false")
    return value == "true"


def drawer_template(spec: dict[str, object]) -> str:
    name = component_name(spec)
    feature = required_string(spec, "feature")
    title = optional_string(spec, "pageTitle", name)
    draft_enabled = draft_mode(spec) == "CREATE_ONLY"
    draft_adapter = f'''  saveDraft: (formData, draftMeta) => save{name}Draft(formData as {name}FormData, draftMeta),
  listDrafts: fetch{name}DraftList,
  loadDraft: load{name}Draft,
''' if draft_enabled else ""
    draft_imports = f", fetch{name}DraftList, load{name}Draft, save{name}Draft" if draft_enabled else ""
    selection_fill_import = f", resolve{name}SelectionFill" if selection_fill_enabled(spec) else ""
    selection_fill_adapter = f"  resolveSelectionFill: resolve{name}SelectionFill,\n" if selection_fill_enabled(spec) else ""
    return f'''<script setup lang="ts">
import DynamicMetaFormDrawer, {{ type DynamicFormAdapter }} from '../../../components/form/DynamicMetaFormDrawer.vue'
import {{ fetch{name}Form, save{name}{draft_imports}{selection_fill_import}, type {name}FormData }} from './{feature}Api'

defineProps<{{ open: boolean; recordId?: string | number }}>()
const emit = defineEmits<{{ close: []; saved: [] }}>()

const adapter: DynamicFormAdapter = {{
  loadForm: async recordId => fetch{name}Form(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => save{name}(formData as {name}FormData, idempotentNo),
{draft_adapter}{selection_fill_adapter}}}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建{title}"
    update-title="编辑{title}"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
'''
    draft_imports = f", fetch{name}DraftList, load{name}Draft, save{name}Draft" if draft_enabled else ""
    draft_state = "const draftItems = ref<Array<{ draftCode: string; draftTitle?: string }>>([])\nconst draftListVisible = ref(false)\nconst draftMeta = ref<{ draftCode?: string; draftTitle?: string }>({})" if draft_enabled else ""
    draft_methods = f'''\nasync function handleSaveDraft() {{ await save{name}Draft(formData.value, draftMeta.value); }}
async function handleViewDrafts() {{ draftItems.value = await fetch{name}DraftList(); draftListVisible.value = true; }}
async function handleLoadDraft(draftCode: string) {{ const draft = await load{name}Draft(draftCode); formData.value = normalizeFormData(draft); draftMeta.value = draft.draftMeta ?? {{}}; draftListVisible.value = false; }}
''' if draft_enabled else ""
    draft_actions = '''
      <template v-if="isCreate">
        <button class="ghost-btn" data-action="view-drafts" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" type="button" @click="handleSaveDraft">保存草稿</button>
      </template>
''' if draft_enabled else ""
    draft_list = '''
      <div v-if="isCreate && draftListVisible" class="generated-form-draft-list">
        <button v-for="item in draftItems" :key="item.draftCode" :data-draft-code="item.draftCode" type="button" @click="handleLoadDraft(item.draftCode)">{{ item.draftTitle ?? item.draftCode }}</button>
      </div>
''' if draft_enabled else ""
    return f'''<script setup lang="ts">
import {{ computed, ref, watch }} from 'vue'
import DynamicFormSection from '../../../components/form/DynamicFormSection.vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import {{ fetch{name}Form, save{name}{draft_imports}, type {name}FormData }} from './{feature}Api'

const props = defineProps<{{ open: boolean; recordId?: string | number }}>()
const emit = defineEmits<{{ close: []; saved: [] }}>()
const loading = ref(false)
const errorMessage = ref('')
const headList = ref<Array<any>>([])
const formData = ref<{name}FormData>({{ main: {{}} }})
{draft_state}
const isCreate = computed(() => props.recordId === undefined)

async function loadForm() {{
  loading.value = true
  errorMessage.value = ''
  try {{ const payload = await fetch{name}Form(props.recordId); headList.value = payload.headList ?? []; formData.value = normalizeFormData(payload.data); }} catch (error) {{ errorMessage.value = error instanceof Error ? error.message : '{title}表单加载失败'; }} finally {{ loading.value = false; }}
}}

function normalizeFormData(source?: Partial<{name}FormData> | null): {name}FormData {{ return {{ ...(source ?? {{}}), main: {{ ...(source?.main ?? {{}}) }} }} }}
async function handleSave() {{ try {{ await save{name}({{ ...formData.value{', draftMeta: draftMeta.value' if draft_enabled else ''} }}, crypto.randomUUID()); emit('saved'); emit('close'); }} catch (error) {{ errorMessage.value = error instanceof Error ? error.message : '正式保存失败'; }} }}
{draft_methods}
watch(() => props.open, open => {{ if (open) void loadForm(); }})
</script>

<template>
  <FormDrawerShell :open="open" :title="isCreate ? '新建{title}' : '编辑{title}'" description="表单字段由后端 headList + data 驱动。" :loading="loading" :error-message="errorMessage" @close="emit('close')">
    <div v-if="headList.length" class="generated-form-drawer__content">
      <DynamicFormSection :head-list="headList" :form-data="formData as any" />
    </div>
    <template #header-actions>{draft_actions}<button class="brand-btn" data-action="save-submit" type="button" @click="handleSave">正式保存</button>{draft_list}</template>
  </FormDrawerShell>
</template>

<style scoped>
.generated-form-drawer__content {{
  width: min(100%, 960px);
  margin: 0 auto;
}}

.generated-form-drawer__content :deep(.form-grid) {{
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}}
</style>
'''


def component_template(spec: dict[str, object]) -> str:
    name = component_name(spec)
    feature = required_string(spec, "feature")
    title = optional_string(spec, "pageTitle", name)
    description = optional_string(spec, "pageDescription", "按公共列表规范展示筛选、操作、数据与分页。")
    list_title = optional_string(spec, "listTitle", title)
    list_description = optional_string(spec, "listDescription", "按业务主档维度展示列表信息。")
    return f'''<script setup lang="ts">
import {{ onMounted, ref }} from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import {name}Drawer from './{name}Drawer.vue'
import {{ fetch{name}ListPage, fetch{name}ListMeta }} from './{feature}Api'
import type {{ FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem }} from '../../../components/list/types'

type ListRow = {{
  id: string | number
  [key: string]: unknown
}}

const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<ListRow[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref({{ page: 1, count: 0, hasLeft: false, hasRight: false }})
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()

onMounted(async () => {{
  try {{
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await fetch{name}ListMeta()
    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])
    await loadList()
  }} catch (error) {{
    errorMessage.value = error instanceof Error ? error.message : '{title}加载失败'
  }} finally {{
    loading.value = false
  }}
}})

async function loadList(page = 1) {{
  const payload = await fetch{name}ListPage({{ pageNum: page, pageSize: 20, keyword: keyword.value, conditions: conditions.value }})
  rows.value = (payload.list ?? []).map((row, index) => ({{ id: String(row.id ?? index), ...row }}))
  pageHelper.value = payload.pageHelper ?? {{ page, count: 0, hasLeft: false, hasRight: false }}
}}

function handleKeywordUpdate(value: string) {{
  keyword.value = value
}}

function handleConditionsUpdate(value: ListFilterCondition[]) {{
  conditions.value = value
}}

async function handleSubmit() {{
  await loadList(1)
}}

async function handleReset() {{
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}}

function renderCell(row: ListRow, attr: string) {{
  const fieldName = attr.includes('.') ? attr.slice(attr.lastIndexOf('.') + 1) : attr
  return String(row[fieldName] ?? row[attr] ?? '—')
}}

function sortButtons(buttons: ListButtonItem[]) {{
  return [...buttons].sort((left, right) => left.sort - right.sort)
}}

function sortRowActions(actions: ListRowActionItem[]) {{
  return [...actions].sort((left, right) => left.sort - right.sort)
}}

function handleHeaderAction(button: ListButtonItem) {{
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {{
    editingId.value = undefined
    drawerOpen.value = true
  }}
}}

function handleRowAction(payload: {{ actionCode: string; row: ListRow }}) {{
  if (payload.actionCode === 'EDIT') {{
    editingId.value = payload.row.id
    drawerOpen.value = true
  }}
}}

function closeDrawer() {{
  drawerOpen.value = false
}}

async function handleDrawerSaved() {{
  await loadList(1)
}}
</script>

<template>
  <section class="generated-list-page">
    <div v-if="loading" class="menu-workspace__empty">{title}加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{{{ errorMessage }}}}</div>
    <ListPageLayout v-else title="{title}" description="{description}">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel
        :filters="filters"
        :keyword="keyword"
        :conditions="conditions"
        @submit="handleSubmit"
        @reset="handleReset"
        @update:keyword="handleKeywordUpdate"
        @update:conditions="handleConditionsUpdate"
      />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        :row-actions="rowActions"
        title="{list_title}"
        description="{list_description}"
        @row-action="handleRowAction"
      >
        <template #header-actions>
          <ListTableHeaderActions :buttons="topButtons" @action="handleHeaderAction" />
        </template>
      </ListDataTable>

      <ListPagination
        :page="pageHelper.page"
        :count="pageHelper.count"
        :has-left="pageHelper.hasLeft"
        :has-right="pageHelper.hasRight"
        @previous="loadList(pageHelper.page - 1)"
        @next="loadList(pageHelper.page + 1)"
      />
    </ListPageLayout>

    <{name}Drawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
'''


def api_template(spec: dict[str, object]) -> str:
    name = component_name(spec)
    feature = required_string(spec, "feature")
    business_code = required_string(spec, "businessCode")
    api_prefix = required_string(spec, "apiPrefix")
    return f'''import {{ post }} from '@xbb-erp/api-sdk'
import type {{ FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem }} from '../../../components/list/types'

export const {feature}BusinessContext = {{ corpid: 'demo-corp', userId: '115014265324309213', businessCode: '{business_code}' }} as const

export type {name}FormData = {{ main?: Record<string, unknown>; [key: string]: unknown }}
export type ListBaseVO<T> = {{
  list: T[]
  pageHelper?: {{ page: number; count: number; hasLeft: boolean; hasRight: boolean }}
}}
type ListPayload<T> = {{ list: T[] }}
type {name}ListRequest = {{ pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }}

export function fetch{name}ListPage(request: {name}ListRequest) {{
  return post<ListBaseVO<Record<string, unknown>>>('{api_prefix}/list', {{ ...{feature}BusinessContext, ...request }})
}}

export function fetch{name}ListMeta() {{
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', {feature}BusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', {feature}BusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', {feature}BusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', {feature}BusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', {feature}BusinessContext),
  ])
}}

export function fetch{name}Form(id?: string | number) {{
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{{ headList: Array<Record<string, unknown>>; data: {name}FormData }}>(`{api_prefix}/${{action}}`, {{ ...{feature}BusinessContext, ...(id === undefined ? {{}} : {{ id }}) }})
}}

export function save{name}(formData: {name}FormData, idempotentNo: string) {{
  return post<number>('{api_prefix}/saveAndSubmit', {{ ...{feature}BusinessContext, ...formData, idempotentNo }})
}}
''' + selection_fill_api_template(spec) + draft_api_template(spec)


def selection_fill_api_template(spec: dict[str, object]) -> str:
    if not selection_fill_enabled(spec):
        return ""
    name = component_name(spec)
    feature = required_string(spec, "feature")
    api_prefix = required_string(spec, "apiPrefix")
    return f'''
export function resolve{name}SelectionFill(fieldAttr: string, referenceId: string | number) {{
  return post<{{ referenceId: string | number; patch: Record<string, unknown> }}>('{api_prefix}/selectionFill', {{
    ...{feature}BusinessContext,
    fieldAttr,
    referenceId,
  }})
}}
'''


def draft_api_template(spec: dict[str, object]) -> str:
    if draft_mode(spec) == "NONE":
        return ""
    name = component_name(spec)
    feature = required_string(spec, "feature")
    api_prefix = required_string(spec, "apiPrefix")
    return f'''
export function save{name}Draft(formData: {name}FormData, draftMeta: Record<string, unknown>) {{
  return post<{{ draftCode: string }}>('{api_prefix}/saveDraft', {{ ...{feature}BusinessContext, ...formData, draftMeta }})
}}

export function fetch{name}DraftList() {{
  return post<Array<{{ draftCode: string; draftTitle?: string }}>>('{api_prefix}/draftList', {feature}BusinessContext)
}}

export function load{name}Draft(draftCode: string) {{
  return post<{name}FormData & {{ draftMeta?: Record<string, unknown> }}>('{api_prefix}/loadDraft', {{ ...{feature}BusinessContext, draftCode }})
}}
'''


def api_metadata_extension(spec: dict[str, object]) -> str:
    name = component_name(spec)
    feature = required_string(spec, "feature")
    api_prefix = required_string(spec, "apiPrefix")
    return f'''\nimport type {{ FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem }} from '../../../components/list/types'

type ListBaseVO<T> = {{ list: T[]; pageHelper?: {{ page: number; count: number; hasLeft: boolean; hasRight: boolean }} }}
type ListPayload<T> = {{ list: T[] }}
type {name}ListPageRequest = {{ pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }}

export function fetch{name}ListPage(request: {name}ListPageRequest) {{
  return post<ListBaseVO<Record<string, unknown>>>('{api_prefix}/list', {{ ...{feature}BusinessContext, ...request }})
}}

export function fetch{name}ListMeta() {{
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', {feature}BusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', {feature}BusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', {feature}BusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', {feature}BusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', {feature}BusinessContext),
  ])
}}
'''


def insert_before(content: str, marker: str, addition: str, target: Path) -> str:
    if marker not in content:
        raise ValueError(f"无法在 {target} 找到生成锚点：{marker}")
    return content.replace(marker, addition + marker, 1)


def validate_spec(spec: dict[str, object]) -> None:
    for key in ("module", "feature", "pageRole", "routePath", "routeName", "componentPath", "registryKey", "moduleApiName", "businessName", "businessCode", "apiPrefix", "componentName", "componentFile"):
        required_string(spec, key)
    if required_string(spec, "pageRole") != "ROOT_PAGE":
        raise ValueError("仅 ROOT_PAGE 可以生成独立前端页面")
    if not required_string(spec, "routePath").startswith("/"):
        raise ValueError("routePath 必须以 / 开头")
    if not required_string(spec, "apiPrefix").startswith("/erp/v1/"):
        raise ValueError("apiPrefix 必须以 /erp/v1/ 开头")
    module_api_name = required_string(spec, "moduleApiName")
    business_name = required_string(spec, "businessName")
    if not re.fullmatch(r"[a-z][A-Za-z0-9]*", module_api_name):
        raise ValueError("moduleApiName 必须是小驼峰")
    if not re.fullmatch(r"[a-z][A-Za-z0-9]*", business_name):
        raise ValueError("businessName 必须是小驼峰")
    expected_api_prefix = f"/erp/v1/{module_api_name}/{business_name}"
    if required_string(spec, "apiPrefix") != expected_api_prefix:
        raise ValueError(f"apiPrefix 必须为 {expected_api_prefix}")
    if required_string(spec, "componentPath") != required_string(spec, "registryKey"):
        raise ValueError("componentPath 必须与 registryKey 一致")
    selection_fill_enabled(spec)


def ensure_api_adapter(api_file: Path, spec: dict[str, object], apply: bool, upgrade_list_page: bool, plans: list[str]) -> None:
    if not api_file.exists():
        plans.append(f"创建 API Adapter：{api_file}")
        if apply:
            api_file.parent.mkdir(parents=True, exist_ok=True)
            api_file.write_text(api_template(spec), encoding="utf-8")
        return
    content = api_file.read_text(encoding="utf-8")
    marker = f"fetch{component_name(spec)}ListMeta"
    if marker not in content:
        plans.append(f"补充公共列表元数据 API：{api_file}")
        if apply and upgrade_list_page:
            api_file.write_text(content + api_metadata_extension(spec), encoding="utf-8")


def ensure_page(project_root: Path, spec: dict[str, object], apply: bool, upgrade_list_page: bool, upgrade_form_drawer: bool, route_only: bool) -> list[str]:
    validate_spec(spec)
    route_path = required_string(spec, "routePath")
    route_name = required_string(spec, "routeName")
    component_path = required_string(spec, "componentPath")
    registry_key = required_string(spec, "registryKey")
    component_file = required_string(spec, "componentFile")
    name = component_name(spec)
    page_component_name = name + "ListPage"
    app_root = project_root / "apps/admin-web/src"
    page_file = app_root / component_file
    api_file = page_file.parent / api_file_name(spec)
    drawer_file = page_file.parent / f"{component_name(spec)}Drawer.vue"
    registry_file = app_root / "pageRegistry.ts"
    router_file = app_root / "router.ts"
    component_import = f"import {page_component_name} from './{component_file}'\n"
    registry_entry = f"  '{registry_key}': {page_component_name},\n"
    router_entry = (
        "          {\n"
        f"            path: '{route_path.removeprefix('/')}',\n"
        f"            name: '{route_name}',\n"
        f"            component: {page_component_name},\n"
        "          },\n"
    )
    plans: list[str] = []
    if route_only and not page_file.exists():
        raise ValueError(f"仅接入路由要求页面已存在：{page_file}")
    if not page_file.exists() and not route_only:
        plans.append(f"创建完整列表页：{page_file}")
        if apply:
            page_file.parent.mkdir(parents=True, exist_ok=True)
            page_file.write_text(component_template(spec), encoding="utf-8")
    elif upgrade_list_page and not route_only:
        plans.append(f"升级列表页公共元数据接入：{page_file}")
        if apply:
            page_file.write_text(component_template(spec), encoding="utf-8")
    if not drawer_file.exists() and not route_only:
        plans.append(f"创建动态表单抽屉：{drawer_file}")
        if apply:
            drawer_file.write_text(drawer_template(spec), encoding="utf-8")
    elif upgrade_form_drawer and not route_only:
        plans.append(f"升级动态表单抽屉：{drawer_file}")
        if apply:
            drawer_file.write_text(drawer_template(spec), encoding="utf-8")
    if not route_only:
        ensure_api_adapter(api_file, spec, apply, upgrade_list_page, plans)
    registry_content = registry_file.read_text(encoding="utf-8")
    if registry_entry not in registry_content:
        plans.append(f"注册页面：{registry_file}")
        if apply:
            registry_content = insert_before(registry_content, "export const pageRegistry = {\n", component_import, registry_file)
            registry_content = insert_before(registry_content, "} as const\n", registry_entry, registry_file)
            registry_file.write_text(registry_content, encoding="utf-8")
    router_content = router_file.read_text(encoding="utf-8")
    if router_entry not in router_content:
        plans.append(f"注册路由：{router_file}")
        if apply:
            router_content = insert_before(router_content, "\nexport function createAdminRouter", "\n" + component_import, router_file)
            router_content = insert_before(router_content, "          {\n            path: '',\n", router_entry, router_file)
            router_file.write_text(router_content, encoding="utf-8")
    return plans


def verify_route_registration(project_root: Path, spec: dict[str, object]) -> None:
    app_root = project_root / "apps/admin-web/src"
    registry_entry = f"'{required_string(spec, 'registryKey')}':"
    router_entry = f"path: '{required_string(spec, 'routePath').removeprefix('/')}'"
    if registry_entry not in (app_root / "pageRegistry.ts").read_text(encoding="utf-8"):
        raise ValueError("页面注册表缺少目标组件路径")
    if router_entry not in (app_root / "router.ts").read_text(encoding="utf-8"):
        raise ValueError("Vue Router 缺少目标路由")


def verify_list_page(page_file: Path, api_file: Path, spec: dict[str, object]) -> None:
    source = page_file.read_text(encoding="utf-8")
    required_tokens = (
        "ListFilterPanel",
        "ListTableHeaderActions",
        "ListPageFooterActions",
        "ListDataTable",
        "ListPagination",
        "fetch",
        "ListMeta",
    )
    missing = [token for token in required_tokens if token not in source]
    if missing:
        raise ValueError(f"列表页缺少公共元数据接入：{', '.join(missing)}")
    api_source = api_file.read_text(encoding="utf-8")
    missing_endpoints = [endpoint for endpoint in LIST_METADATA_ENDPOINTS if f"/erp/v1/common/list/{endpoint}" not in api_source]
    if missing_endpoints:
        raise ValueError(f"API Adapter 缺少公共列表元数据请求：{', '.join(missing_endpoints)}")
    drawer_source = (page_file.parent / f"{component_name(spec)}Drawer.vue").read_text(encoding="utf-8")
    required_form_tokens = ("DynamicMetaFormDrawer", "adapter", "fetch")
    missing_form = [token for token in required_form_tokens if token not in drawer_source]
    if missing_form:
        raise ValueError(f"动态表单抽屉缺少 headList 驱动能力：{', '.join(missing_form)}")
    if "DynamicMetaFormDrawer" not in drawer_source:
        raise ValueError("动态表单抽屉必须使用 DynamicMetaFormDrawer 渲染 headList")
    forbidden_form_tokens = ("itemFields", "addItemRow", "添加明细")
    leaked_structure = [token for token in forbidden_form_tokens if token in drawer_source]
    if leaked_structure:
        raise ValueError(f"动态表单抽屉不应预设子档结构：{', '.join(leaked_structure)}")
    if "addItem" not in api_source or "updateItem" not in api_source:
        raise ValueError("API Adapter 缺少 addItem/updateItem 表单初始化链路")
    if "ListBaseVO<" not in api_source:
        raise ValueError("API Adapter 必须将列表接口响应声明为 ListBaseVO")
    if draft_mode(spec) == "CREATE_ONLY" and f"save{component_name(spec)}Draft" not in drawer_source:
        raise ValueError("CREATE_ONLY 页面缺少创建态草稿能力")
    if draft_mode(spec) == "NONE" and "saveDraft" in drawer_source:
        raise ValueError("NONE 页面不应生成草稿能力")
    if selection_fill_enabled(spec):
        required_selection_tokens = ("resolveSelectionFill", "selectionFill")
        if any(token not in drawer_source for token in ("resolveSelectionFill",)):
            raise ValueError("selectionFill 页面抽屉必须将回填方法注册到 DynamicFormAdapter")
        if any(token not in api_source for token in required_selection_tokens):
            raise ValueError("selectionFill 页面 API Adapter 缺少回填请求")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", type=Path, required=True)
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--upgrade-list-page", action="store_true", help="显式重建已有生成列表页的公共元数据接入")
    parser.add_argument("--upgrade-form-drawer", action="store_true", help="显式重建已有生成表单抽屉")
    parser.add_argument("--route-only", action="store_true", help="仅为已有页面补齐 Vue Router 与页面注册表")
    args = parser.parse_args()
    spec = load_page_spec(args.spec)
    if args.route_only and (args.upgrade_list_page or args.upgrade_form_drawer):
        raise ValueError("--route-only 不能与页面或抽屉升级参数同时使用")
    plans = ensure_page(args.project_root.resolve(), spec, args.apply, args.upgrade_list_page, args.upgrade_form_drawer, args.route_only)
    if plans:
        print("页面接入计划：")
        print("\n".join(f"- {plan}" for plan in plans))
        if not args.apply:
            print("使用 --apply 执行生成；升级已有列表页还需指定 --upgrade-list-page")
            return
    if args.route_only:
        verify_route_registration(args.project_root.resolve(), spec)
        print("已有页面的 Vue Router 与页面注册表已完成接入")
        return
    page_file = args.project_root.resolve() / "apps/admin-web/src" / required_string(spec, "componentFile")
    verify_list_page(page_file, page_file.parent / api_file_name(spec), spec)
    print("前端列表页、公共元数据、路由和页面注册表已完成接入")


if __name__ == "__main__":
    main()
