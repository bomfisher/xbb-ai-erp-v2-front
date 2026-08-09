<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DynamicFormSection from '../../components/form/DynamicFormSection.vue'
import FormDrawerShell from '../../components/form/FormDrawerShell.vue'
import { fetchDemoForm, saveDemo, fetchDemoDraftList, loadDemoDraft, saveDemoDraft, type DemoFormData } from './demoApi'

const props = defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const loading = ref(false)
const errorMessage = ref('')
const headList = ref<Array<any>>([])
const formData = ref<DemoFormData>({ main: {} })
const draftItems = ref<Array<{ draftCode: string; draftTitle?: string }>>([])
const draftListVisible = ref(false)
const draftMeta = ref<{ draftCode?: string; draftTitle?: string }>({})
const isCreate = computed(() => props.recordId === undefined)

async function loadForm() {
  loading.value = true
  errorMessage.value = ''
  try { const payload = await fetchDemoForm(props.recordId); headList.value = payload.headList ?? []; formData.value = normalizeFormData(payload.data); } catch (error) { errorMessage.value = error instanceof Error ? error.message : 'DEMO表单加载失败'; } finally { loading.value = false; }
}

function normalizeFormData(source?: Partial<DemoFormData> | null): DemoFormData { return { ...(source ?? {}), main: { ...(source?.main ?? {}) } } }
async function handleSave() { try { await saveDemo({ ...formData.value, draftMeta: draftMeta.value }, crypto.randomUUID()); emit('saved'); emit('close'); } catch (error) { errorMessage.value = error instanceof Error ? error.message : '正式保存失败'; } }

async function handleSaveDraft() { await saveDemoDraft(formData.value, draftMeta.value); }
async function handleViewDrafts() { draftItems.value = await fetchDemoDraftList(); draftListVisible.value = true; }
async function handleLoadDraft(draftCode: string) { const draft = await loadDemoDraft(draftCode); formData.value = normalizeFormData(draft); draftMeta.value = draft.draftMeta ?? {}; draftListVisible.value = false; }

watch(() => props.open, open => { if (open) void loadForm(); })
</script>

<template>
  <FormDrawerShell :open="open" :title="isCreate ? '新建DEMO' : '编辑DEMO'" description="表单字段由后端 headList + data 驱动。" :loading="loading" :error-message="errorMessage" @close="emit('close')">
    <div v-if="headList.length" class="generated-form-drawer__content">
      <DynamicFormSection :head-list="headList" :form-data="formData as any" />
    </div>
    <template #header-actions>
      <template v-if="isCreate">
        <button class="ghost-btn" data-action="view-drafts" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" type="button" @click="handleSaveDraft">保存草稿</button>
      </template>
<button class="brand-btn" data-action="save-submit" type="button" @click="handleSave">正式保存</button>
      <div v-if="isCreate && draftListVisible" class="generated-form-draft-list">
        <button v-for="item in draftItems" :key="item.draftCode" :data-draft-code="item.draftCode" type="button" @click="handleLoadDraft(item.draftCode)">{{ item.draftTitle ?? item.draftCode }}</button>
      </div>
</template>
  </FormDrawerShell>
</template>

<style scoped>
.generated-form-drawer__content {
  width: min(100%, 960px);
  margin: 0 auto;
}

.generated-form-drawer__content :deep(.form-grid) {
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}
</style>
