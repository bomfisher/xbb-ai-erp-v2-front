<script setup lang="ts">
import { computed, ref } from 'vue'

type DictionaryOption = { value: string; label: string; enabled: boolean }
type DictionaryField = { code: string; name: string; type: string; description: string; options: DictionaryOption[] }
type DictionaryDocument = { code: string; name: string; referenceNo: string; fields: DictionaryField[] }
type DictionaryGroup = { code: string; name: string; documents: DictionaryDocument[] }

const groups = ref<DictionaryGroup[]>([
  {
    code: 'SALES',
    name: '销售业务',
    documents: [
      { code: 'SALES_ORDER', name: '销售订单', referenceNo: 'SO', fields: createFields('销售订单') },
      { code: 'SALES_OUTBOUND', name: '销售出库', referenceNo: 'SOB', fields: createFields('销售出库') },
      { code: 'SALES_INVOICE', name: '销售发票', referenceNo: 'SI', fields: createFields('销售发票') },
    ],
  },
  {
    code: 'PURCHASE',
    name: '采购业务',
    documents: [
      { code: 'PURCHASE_ORDER', name: '采购订单', referenceNo: 'PO', fields: createFields('采购订单') },
      { code: 'PURCHASE_INBOUND', name: '采购入库', referenceNo: 'PI', fields: createFields('采购入库') },
    ],
  },
  {
    code: 'MASTER_DATA',
    name: '基础资料',
    documents: [
      { code: 'CUSTOMER', name: '客户', referenceNo: 'CUS', fields: createFields('客户') },
      { code: 'SUPPLIER', name: '供应商', referenceNo: 'SUP', fields: createFields('供应商') },
      { code: 'WAREHOUSE', name: '仓库', referenceNo: 'WH', fields: createFields('仓库') },
    ],
  },
])

const selectedGroupCode = ref('SALES')
const selectedDocumentCode = ref('SALES_ORDER')
const selectedFieldCode = ref('STATUS')
const newOption = ref({ value: '', label: '' })
const saved = ref(false)

const selectedGroup = computed(() => groups.value.find(group => group.code === selectedGroupCode.value) ?? groups.value[0])
const selectedDocument = computed(() => selectedGroup.value.documents.find(document => document.code === selectedDocumentCode.value) ?? selectedGroup.value.documents[0])
const selectedField = computed(() => selectedDocument.value.fields.find(field => field.code === selectedFieldCode.value) ?? selectedDocument.value.fields[0])

function createFields(documentName: string): DictionaryField[] {
  return [
    { code: 'STATUS', name: `${documentName}状态`, type: '下拉单选', description: '控制业务单据当前是否允许继续使用。', options: [{ value: 'NORMAL', label: '正常', enabled: true }, { value: 'DISABLED', label: '停用', enabled: true }] },
    { code: 'APPROVAL_MODE', name: '审核方式', type: '下拉单选', description: '配置业务单据的审核流转方式。', options: [{ value: 'REQUIRED', label: '必须审核', enabled: true }, { value: 'AUTO', label: '自动审核', enabled: true }] },
    { code: 'SETTLEMENT_MODE', name: '结算方式', type: '下拉单选', description: '供业务单据选择对应的结算方式。', options: [{ value: 'CASH', label: '现结', enabled: true }, { value: 'MONTHLY', label: '月结', enabled: true }] },
  ]
}

function selectGroup(group: DictionaryGroup) {
  selectedGroupCode.value = group.code
  selectedDocumentCode.value = group.documents[0]?.code ?? ''
  selectedFieldCode.value = group.documents[0]?.fields[0]?.code ?? ''
}

function selectDocument(document: DictionaryDocument) {
  selectedDocumentCode.value = document.code
  selectedFieldCode.value = document.fields[0]?.code ?? ''
}

function addOption() {
  const value = newOption.value.value.trim()
  const label = newOption.value.label.trim()
  if (!value || !label || selectedField.value.options.some(option => option.value === value)) return
  selectedField.value.options.push({ value, label, enabled: true })
  newOption.value = { value: '', label: '' }
}

function removeOption(value: string) {
  selectedField.value.options = selectedField.value.options.filter(option => option.value !== value)
}
</script>

<template>
  <section class="dictionary-page">
    <header class="dictionary-header">
      <div>
        <p class="dictionary-eyebrow">系统管理 / 数据字典</p>
        <h1>数据字典</h1>
        <p>按业务单据维护字段定义与可选字典内容。</p>
      </div>
      <el-button type="primary" @click="saved = true">保存配置</el-button>
    </header>

    <p v-if="saved" class="dictionary-success" role="status">数据字典配置已保存</p>

    <div class="dictionary-layout">
      <aside class="dictionary-panel dictionary-navigation">
        <div class="dictionary-panel__heading">业务单据 <span>{{ groups.reduce((total, group) => total + group.documents.length, 0) }}</span></div>
        <div v-for="group in groups" :key="group.code" class="dictionary-group">
          <button type="button" class="dictionary-group__button" :class="{ 'is-active': group.code === selectedGroupCode }" @click="selectGroup(group)">
            <span>{{ group.name }}</span><small>{{ group.documents.length }}</small>
          </button>
          <button v-for="document in group.documents" :key="document.code" type="button" class="dictionary-document" :class="{ 'is-selected': document.code === selectedDocumentCode }" @click="selectDocument(document)">
            <span>{{ document.name }}</span><small>{{ document.referenceNo }}</small>
          </button>
        </div>
      </aside>

      <main class="dictionary-panel dictionary-fields">
        <div class="dictionary-panel__heading">
          <div><strong>{{ selectedDocument.name }}</strong><small>{{ selectedDocument.referenceNo }} · 字段定义</small></div>
          <span>{{ selectedDocument.fields.length }} 个字段</span>
        </div>
        <div class="dictionary-field-list">
          <button v-for="field in selectedDocument.fields" :key="field.code" type="button" class="dictionary-field" :class="{ 'is-selected': field.code === selectedFieldCode }" @click="selectedFieldCode = field.code">
            <span><strong>{{ field.name }}</strong><small>{{ field.code }} · {{ field.type }}</small></span>
            <span class="dictionary-field__arrow">›</span>
          </button>
        </div>
      </main>

      <aside class="dictionary-panel dictionary-options">
        <div class="dictionary-panel__heading">
          <div><strong>{{ selectedField.name }}</strong><small>{{ selectedField.code }}</small></div>
          <span>{{ selectedField.options.length }} 项</span>
        </div>
        <p class="dictionary-description">{{ selectedField.description }}</p>
        <div class="dictionary-option-editor">
          <el-input v-model="newOption.label" aria-label="字典显示名称" placeholder="显示名称" />
          <el-input v-model="newOption.value" aria-label="字典选项值" placeholder="选项值" @keyup.enter="addOption" />
          <el-button type="primary" plain @click="addOption">新增内容</el-button>
        </div>
        <div class="dictionary-option-list">
          <div v-for="option in selectedField.options" :key="option.value" class="dictionary-option">
            <div><strong>{{ option.label }}</strong><small>{{ option.value }}</small></div>
            <el-tag v-if="option.enabled" type="success" effect="plain">启用</el-tag>
            <el-button text type="danger" aria-label="删除字典项" @click="removeOption(option.value)">删除</el-button>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.dictionary-page { min-height: 100%; padding: 28px; color: #1e293b; background: #f8fafc; }
.dictionary-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 18px; }
.dictionary-eyebrow { margin: 0 0 6px; color: #64748b; font-size: 12px; }
.dictionary-header h1 { margin: 0; color: #0f172a; font-size: 25px; letter-spacing: -.02em; }
.dictionary-header p:last-child { margin: 8px 0 0; color: #64748b; font-size: 14px; }
.dictionary-success { margin: 0 0 14px; padding: 10px 14px; border: 1px solid #bbf7d0; border-radius: 8px; background: #f0fdf4; color: #166534; font-size: 13px; }
.dictionary-layout { display: grid; grid-template-columns: 236px minmax(300px, 1fr) minmax(330px, .95fr); gap: 16px; align-items: stretch; }
.dictionary-panel { min-height: 560px; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; box-shadow: 0 6px 20px rgb(15 23 42 / 5%); }
.dictionary-panel__heading { display: flex; align-items: center; justify-content: space-between; min-height: 62px; padding: 0 18px; border-bottom: 1px solid #e2e8f0; color: #334155; font-size: 14px; font-weight: 650; }
.dictionary-panel__heading > span { color: #64748b; font-size: 12px; font-weight: 500; }
.dictionary-panel__heading small { display: block; margin-top: 5px; color: #94a3b8; font-size: 12px; font-weight: 400; }
.dictionary-group { padding: 8px; }
.dictionary-group__button, .dictionary-document, .dictionary-field { width: 100%; border: 0; cursor: pointer; text-align: left; }
.dictionary-group__button { display: flex; align-items: center; justify-content: space-between; padding: 9px 10px; background: transparent; color: #334155; font-weight: 650; }
.dictionary-group__button.is-active { color: #1d4ed8; }
.dictionary-group__button small { color: #94a3b8; font-size: 11px; }
.dictionary-document { display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 10px 22px; border-radius: 7px; background: transparent; color: #475569; transition: background 180ms ease, color 180ms ease; }
.dictionary-document:hover, .dictionary-document.is-selected { background: #eff6ff; color: #1d4ed8; }
.dictionary-document small { color: #94a3b8; font-size: 11px; }
.dictionary-field-list { padding: 8px; }
.dictionary-field { display: flex; align-items: center; justify-content: space-between; padding: 16px 14px; border-bottom: 1px solid #f1f5f9; background: transparent; color: #334155; transition: background 180ms ease, color 180ms ease; }
.dictionary-field:hover, .dictionary-field.is-selected { background: #eff6ff; color: #1d4ed8; }
.dictionary-field strong, .dictionary-option strong { display: block; font-size: 14px; }
.dictionary-field small, .dictionary-option small { display: block; margin-top: 5px; color: #94a3b8; font-size: 12px; font-weight: 400; }
.dictionary-field__arrow { color: #94a3b8; font-size: 22px; }
.dictionary-description { margin: 0; padding: 16px 18px; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 13px; line-height: 1.6; }
.dictionary-option-editor { display: grid; gap: 10px; padding: 16px 18px; border-bottom: 1px solid #e2e8f0; }
.dictionary-option-list { padding: 6px 18px; }
.dictionary-option { display: grid; grid-template-columns: 1fr auto auto; gap: 10px; align-items: center; padding: 13px 0; border-bottom: 1px solid #f1f5f9; }
@media (max-width: 1100px) { .dictionary-layout { grid-template-columns: 220px minmax(280px, 1fr); } .dictionary-options { grid-column: 1 / -1; min-height: auto; } }
@media (max-width: 700px) { .dictionary-page { padding: 16px; } .dictionary-header { align-items: flex-start; flex-direction: column; } .dictionary-layout { grid-template-columns: 1fr; } .dictionary-options { grid-column: auto; } .dictionary-panel { min-height: auto; } }
</style>
