#!/usr/bin/env python3
import argparse
from pathlib import Path

from validate_page_spec import parse_spec

def write_new(path: Path, content: str) -> None:
    if path.exists():
        print(f"跳过已有文件：{path}")
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(f"生成：{path}")

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("spec", type=Path)
    args = parser.parse_args()
    spec = parse_spec(args.spec)
    root = args.project_root.resolve()
    module_dir = root / "apps/admin-web/src/modules" / spec["module"] / spec["feature"]
    component_name = spec["componentName"]
    api_prefix = spec["apiPrefix"]
    business_code = spec["businessCode"]
    feature = spec["feature"]

    write_new(module_dir / f"{feature}Api.ts", f'''import {{ post }} from '@xbb-erp/api-sdk'\n\nexport const {feature}BusinessContext = {{ corpid: 'demo-corp', userId: '115014265324309213', businessCode: '{business_code}' }} as const\nexport type {component_name}FormData = {{ main: Record<string, unknown>; items: Record<string, unknown>[] }}\nexport type {component_name}ListResponse = {{ list: Array<Record<string, unknown>>; pageHelper: {{ page: number; count: number; hasLeft: boolean; hasRight: boolean }} }}\n\nexport function fetch{component_name}List(pageNum: number, pageSize: number) {{\n  return post<{component_name}ListResponse>('{api_prefix}/list', {{ ...{feature}BusinessContext, pageNum, pageSize }})\n}}\n\nexport function fetch{component_name}Form(id?: string | number) {{\n  const action = id === undefined ? 'addItem' : 'updateItem'\n  return post<{{ headList: Array<Record<string, unknown>>; data: {component_name}FormData }}>(`{api_prefix}/${{action}}`, {{ ...{feature}BusinessContext, ...(id === undefined ? {{}} : {{ id }}) }})\n}}\n\nexport function save{component_name}(formData: {component_name}FormData, idempotentNo: string) {{\n  return post<number>('{api_prefix}/save', {{ ...{feature}BusinessContext, ...formData, idempotentNo }})\n}}\n''')

    write_new(module_dir / f"{component_name}Drawer.vue", f'''<script setup lang="ts">\nimport {{ computed, ref, watch }} from 'vue'\nimport DynamicFormField from '../../../components/form/DynamicFormField.vue'\nimport FormDrawerShell from '../../../components/form/FormDrawerShell.vue'\nimport {{ fetch{component_name}Form, save{component_name}, type {component_name}FormData }} from './{feature}Api'\n\nconst props = defineProps<{{ open: boolean; recordId?: string | number }}>()\nconst emit = defineEmits<{{ close: []; saved: [] }}>()\nconst loading = ref(false)\nconst errorMessage = ref('')\nconst fields = ref<Array<any>>([])\nconst formData = ref<{component_name}FormData>({{ main: {{}}, items: [] }})\nconst mainFields = computed(() => fields.value.filter(field => String(field.attr).startsWith('main.')))\n\nasync function loadForm() {{\n  loading.value = true\n  errorMessage.value = ''\n  try {{\n    const payload = await fetch{component_name}Form(props.recordId)\n    fields.value = payload.headList ?? []\n    formData.value = {{ main: {{ ...(payload.data?.main ?? {{}}) }}, items: [...(payload.data?.items ?? [])] }}\n  }} catch (error) {{ errorMessage.value = error instanceof Error ? error.message : '采购入库表单加载失败' }} finally {{ loading.value = false }}\n}}\n\nasync function save() {{\n  try {{ await save{component_name}(formData.value, crypto.randomUUID()); emit('saved'); emit('close') }} catch (error) {{ errorMessage.value = error instanceof Error ? error.message : '采购入库保存失败' }}\n}}\n\nwatch(() => props.open, open => {{ if (open) void loadForm() }})\n</script>\n\n<template>\n  <FormDrawerShell :open="open" :title="recordId === undefined ? '新建采购入库单' : '编辑采购入库单'" description="采购入库明细作为嵌入区块维护，不提供独立页面。" :loading="loading" :error-message="errorMessage" :footer-disabled="loading" @close="emit('close')" @save="save">\n    <div class="form-grid"><DynamicFormField v-for="field in mainFields" :key="field.attr" :field="field" :form-data="formData as any" /></div>\n    <section class="surface-card"><h3>入库明细</h3><el-empty v-if="formData.items.length === 0" description="请从采购订单或收料通知带入入库明细" /><el-table v-else :data="formData.items"><el-table-column prop="skuId" label="SKU" /><el-table-column prop="qty" label="入库数量" /><el-table-column prop="batchNo" label="批次号" /></el-table></section>\n  </FormDrawerShell>\n</template>\n''')

    write_new(module_dir / f"{component_name}ListPage.vue", f'''<script setup lang="ts">\nimport {{ onMounted, ref }} from 'vue'\nimport ListDataTable from '../../../components/list/ListDataTable.vue'\nimport ListPageLayout from '../../../components/list/ListPageLayout.vue'\nimport type {{ HeaderField }} from '../../../components/list/types'\nimport {component_name}Drawer from './{component_name}Drawer.vue'\nimport {{ fetch{component_name}List }} from './{feature}Api'\n\nconst loading = ref(true)\nconst errorMessage = ref('')\nconst drawerOpen = ref(false)\nconst editingId = ref<string | number | undefined>()\nconst rows = ref<Array<Record<string, unknown>>>([])\nconst headers: HeaderField[] = [\n  {{ attr: 'inboundNo', attrName: '入库单号', fieldType: '1', required: 0, editable: 0, itemList: [] }},\n  {{ attr: 'vendorId', attrName: '供应商', fieldType: '1', required: 0, editable: 0, itemList: [] }},\n  {{ attr: 'warehouseId', attrName: '仓库', fieldType: '1', required: 0, editable: 0, itemList: [] }},\n  {{ attr: 'bizStatus', attrName: '业务状态', fieldType: '1', required: 0, editable: 0, itemList: [] }},\n]\nasync function loadList() {{ loading.value = true; errorMessage.value = ''; try {{ const payload = await fetch{component_name}List(1, 20); rows.value = payload.list ?? [] }} catch (error) {{ errorMessage.value = error instanceof Error ? error.message : '采购入库列表加载失败' }} finally {{ loading.value = false }} }}\nfunction renderCell(row: Record<string, unknown>, attr: string) {{ return String(row[attr] ?? '—') }}\nfunction openCreate() {{ editingId.value = undefined; drawerOpen.value = true }}\nfunction closeDrawer() {{ drawerOpen.value = false }}\nonMounted(() => void loadList())\n</script>\n\n<template>\n  <ListPageLayout title="采购入库单" description="按采购订单或收料通知形成正式入库事实。">\n    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon />\n    <el-button type="primary" :disabled="loading" @click="openCreate">新建入库单</el-button>\n    <ListDataTable :headers="headers" :rows="rows" :render-cell="renderCell" :row-actions="[]" title="采购入库列表" description="仅展示采购入库主档。" />\n  </ListPageLayout>\n  <{component_name}Drawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="loadList" />\n</template>\n''')

    write_new(module_dir / f"{component_name}Route.spec.ts", f'''import {{ readFileSync }} from 'node:fs'\nimport {{ fileURLToPath }} from 'node:url'\nimport {{ describe, expect, it }} from 'vitest'\n\nconst routerSource = readFileSync(fileURLToPath(new URL('../../../router.ts', import.meta.url)), 'utf8')\nconst registrySource = readFileSync(fileURLToPath(new URL('../../../pageRegistry.ts', import.meta.url)), 'utf8')\n\ndescribe('{component_name} route', () => {{\n  it('registers the root page without an item route', () => {{\n    expect(registrySource).toContain("'{spec['registryKey']}': {component_name}ListPage")\n    expect(routerSource).toContain("path: '{spec['routePath'].lstrip('/')}'")\n    expect(routerSource).not.toContain("path: '{spec['routePath'].lstrip('/')}-items'")\n  }})\n}})\n''')

    page_path = module_dir / f"{component_name}ListPage.vue"
    page_content = page_path.read_text(encoding="utf-8")
    page_content = page_content.replace(
        "const rows = ref<Array<Record<string, unknown>>>([])",
        "type ListRow = { id: string | number; [key: string]: unknown }\nconst rows = ref<ListRow[]>([])",
    ).replace(
        "rows.value = payload.list ?? []",
        "rows.value = (payload.list ?? []).map((row, index) => ({ id: String(row.id ?? row.inboundNo ?? index), ...row }))",
    ).replace(
        "function renderCell(row: Record<string, unknown>, attr: string)",
        "function renderCell(row: ListRow, attr: string)",
    )
    page_path.write_text(page_content, encoding="utf-8")

    route_test_path = module_dir / f"{component_name}Route.spec.ts"
    route_test_content = route_test_path.read_text(encoding="utf-8")
    route_test_content = route_test_content.replace(
        "import { readFileSync } from 'node:fs'\nimport { fileURLToPath } from 'node:url'\n",
        "",
    ).replace(
        "import { readFileSync } from 'node:fs'\nimport { resolve } from 'node:path'\n",
        "",
    ).replace(
        "const routerSource = readFileSync(fileURLToPath(new URL('../../../router.ts', import.meta.url)), 'utf8')\nconst registrySource = readFileSync(fileURLToPath(new URL('../../../pageRegistry.ts', import.meta.url)), 'utf8')",
        "const routerSource = Object.values(import.meta.glob('../../../router.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string\nconst registrySource = Object.values(import.meta.glob('../../../pageRegistry.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string",
    ).replace(
        "const routerSource = readFileSync(resolve(process.cwd(), 'src/router.ts'), 'utf8')\nconst registrySource = readFileSync(resolve(process.cwd(), 'src/pageRegistry.ts'), 'utf8')",
        "const routerSource = Object.values(import.meta.glob('../../../router.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string\nconst registrySource = Object.values(import.meta.glob('../../../pageRegistry.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string",
    )
    route_test_path.write_text(route_test_content, encoding="utf-8")

if __name__ == "__main__":
    main()
