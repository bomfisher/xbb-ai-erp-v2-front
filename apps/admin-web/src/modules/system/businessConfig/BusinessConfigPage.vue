<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  fetchBusinessConfigCatalog,
  fetchBusinessConfigDetail,
  saveBusinessConfig,
  saveGlobalBusinessConfig,
  type BusinessConfigCategory,
  type BusinessConfigDetail,
  type BusinessConfigDocument,
} from './businessConfigApi'

const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const categories = ref<BusinessConfigCategory[]>([])
const selectedCategoryCode = ref('')
const detail = ref<BusinessConfigDetail | null>(null)
const autoApprovalBusinessCodes = ref<string[]>([])
const values = ref<Record<string, Record<string, string>>>({})

const isGlobalConfig = computed(() => selectedCategoryCode.value === 'GLOBAL')

const documentGroups = computed(() => {
  const groups = new Map<string, { name: string; documents: NonNullable<BusinessConfigDetail['documents']> }>()
  for (const document of detail.value?.documents ?? []) {
    const group = groups.get(document.categoryCode) ?? { name: document.categoryName, documents: [] }
    group.documents.push(document)
    groups.set(document.categoryCode, group)
  }
  return [...groups.entries()].map(([code, group]) => ({ code, ...group }))
})

onMounted(() => {
  void loadCatalog()
})

async function loadCatalog() {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    categories.value = await fetchBusinessConfigCatalog()
    const categoryCode = categories.value[0]?.code ?? ''
    if (categoryCode) {
      await loadDetail(categoryCode)
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '系统配置加载失败'
  } finally {
    loading.value = false
  }
}

async function loadDetail(categoryCode: string) {
  selectedCategoryCode.value = categoryCode
  errorMessage.value = ''
  successMessage.value = ''

  try {
    detail.value = await fetchBusinessConfigDetail(categoryCode)
    autoApprovalBusinessCodes.value = detail.value.documents
      .filter((document) => document.items.some((item) => item.value === 'AUTO'))
      .map((document) => document.businessCode)
    values.value = Object.fromEntries(
      detail.value.documents.map((document) => [
        document.businessCode,
        Object.fromEntries(document.items.map((item) => [item.code, item.value])),
      ]),
    )
  } catch (error) {
    detail.value = null
    errorMessage.value = error instanceof Error ? error.message : '系统配置加载失败'
  }
}

async function handleGlobalSave() {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await saveGlobalBusinessConfig(autoApprovalBusinessCodes.value)
    successMessage.value = '全局配置已保存'
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '全局配置保存失败'
  } finally {
    saving.value = false
  }
}

async function handleSave(document: BusinessConfigDocument) {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await saveBusinessConfig(document.businessCode, values.value[document.businessCode] ?? {})
    successMessage.value = `${document.businessName}配置已保存`
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '系统配置保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="business-config-page">
    <header class="business-config-page__header">
      <div>
        <h2>系统配置</h2>
        <p>{{ isGlobalConfig ? '统一维护各业务单据的审核规则，勾选后单据提交时自动审核。' : '维护业务单据的其他控制规则。' }}</p>
      </div>
      <el-button v-if="isGlobalConfig" type="primary" :loading="saving" @click="handleGlobalSave">保存</el-button>
    </header>

    <div v-if="loading" class="business-config-page__state">系统配置加载中</div>
    <div v-else-if="errorMessage" class="business-config-page__state business-config-page__state--error">
      {{ errorMessage }}
    </div>
    <div v-else class="business-config-page__layout">
      <nav class="business-config-page__categories" aria-label="系统配置目录">
        <button
          v-for="category in categories"
          :key="category.code"
          type="button"
          :class="{ 'is-active': category.code === selectedCategoryCode }"
          @click="loadDetail(category.code)"
        >
          {{ category.name }}
        </button>
      </nav>

      <main class="business-config-page__content">
        <p v-if="successMessage" class="business-config-page__message" role="status">
          {{ successMessage }}
        </p>
        <section v-if="isGlobalConfig" class="business-config-page__group">
          <div class="business-config-page__group-header">
            <h3>需要自动审核的单据</h3>
            <p>未选中的单据需要人工审核。</p>
          </div>
          <div v-for="group in documentGroups" :key="group.code" class="business-config-page__row">
            <h4>{{ group.name }}</h4>
            <el-checkbox-group v-model="autoApprovalBusinessCodes">
              <el-checkbox
                v-for="document in group.documents"
                :key="document.businessCode"
                :value="document.businessCode"
              >
                {{ document.businessName }}
              </el-checkbox>
            </el-checkbox-group>
          </div>
        </section>
        <article
          v-for="document in detail?.documents"
          v-if="!isGlobalConfig"
          :key="document.businessCode"
          class="business-config-page__document"
        >
          <header>
            <h3>{{ document.businessName }}</h3>
            <el-button type="primary" :loading="saving" @click="handleSave(document)">保存</el-button>
          </header>
          <div v-for="item in document.items" :key="item.code" class="business-config-page__item">
            <div>
              <h4>{{ item.title }}</h4>
              <p v-if="item.helpText">{{ item.helpText }}</p>
            </div>
            <el-radio-group v-model="values[document.businessCode][item.code]">
              <el-radio v-for="option in item.options" :key="option.value" :value="option.value">
                {{ option.label }}
              </el-radio>
            </el-radio-group>
          </div>
        </article>
      </main>
    </div>
  </section>
</template>

<style scoped>
.business-config-page {
  padding: 24px;
  color: #1f2937;
}

.business-config-page__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.business-config-page__header h2,
.business-config-page__group h3,
.business-config-page__row h4 {
  margin: 0;
}

.business-config-page__header h2 {
  font-size: 24px;
}

.business-config-page__header p,
.business-config-page__group-header p {
  margin: 8px 0 0;
  color: #6b7280;
}

.business-config-page__layout {
  display: grid;
  grid-template-columns: 196px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.business-config-page__categories {
  padding: 8px;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.business-config-page__categories button {
  display: block;
  width: 100%;
  padding: 11px 12px;
  color: #475569;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 7px;
}

.business-config-page__categories button:hover,
.business-config-page__categories button.is-active {
  color: #1d4ed8;
  font-weight: 600;
  background: #e8f1ff;
}

.business-config-page__content {
  min-width: 0;
}

.business-config-page__group {
  overflow: hidden;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.business-config-page__document {
  overflow: hidden;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.business-config-page__document > header,
.business-config-page__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
}

.business-config-page__item {
  border-top: 1px solid #eef2f7;
}

.business-config-page__item h4,
.business-config-page__item p {
  margin: 0;
}

.business-config-page__item p {
  margin-top: 6px;
  color: #6b7280;
}

.business-config-page__group-header,
.business-config-page__row {
  padding: 18px 20px;
}

.business-config-page__group-header {
  border-bottom: 1px solid #eef2f7;
}

.business-config-page__group-header h3 {
  font-size: 16px;
}

.business-config-page__row {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr);
  gap: 20px;
  align-items: center;
  border-bottom: 1px solid #eef2f7;
}

.business-config-page__row:last-child {
  border-bottom: 0;
}

.business-config-page__row h4 {
  font-size: 14px;
}

.business-config-page__row :deep(.el-checkbox-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
}

.business-config-page__row :deep(.el-checkbox) {
  margin-right: 0;
}

.business-config-page__state {
  padding: 36px;
  color: #64748b;
  text-align: center;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
}

.business-config-page__state--error {
  color: #b91c1c;
}

.business-config-page__message {
  padding: 10px 12px;
  margin: 0 0 16px;
  color: #047857;
  background: #ecfdf5;
  border-radius: 8px;
}

@media (max-width: 760px) {
  .business-config-page {
    padding: 16px;
  }

  .business-config-page__layout,
  .business-config-page__row {
    grid-template-columns: 1fr;
  }

  .business-config-page__row {
    gap: 12px;
  }
}
</style>
