<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DynamicFormField from '../../../components/form/DynamicFormField.vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import { fetchPurchaseInboundForm, savePurchaseInbound, type PurchaseInboundFormData } from './inboundApi'

const props = defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const loading = ref(false)
const errorMessage = ref('')
const headList = ref<Array<any>>([])
const formData = ref<PurchaseInboundFormData>({ main: {} })

const isCreate = computed(() => props.recordId === undefined)

async function loadForm() {
  loading.value = true
  errorMessage.value = ''
  try { const payload = await fetchPurchaseInboundForm(props.recordId); headList.value = payload.headList ?? []; formData.value = normalizeFormData(payload.data); } catch (error) { errorMessage.value = error instanceof Error ? error.message : '采购入库单表单加载失败'; } finally { loading.value = false; }
}

function normalizeFormData(source?: Partial<PurchaseInboundFormData> | null): PurchaseInboundFormData { return { ...(source ?? {}), main: { ...(source?.main ?? {}) } } }
async function handleSave() { try { await savePurchaseInbound({ ...formData.value }, crypto.randomUUID()); emit('saved'); emit('close'); } catch (error) { errorMessage.value = error instanceof Error ? error.message : '正式保存失败'; } }

watch(() => props.open, open => { if (open) void loadForm(); })
</script>

<template>
  <FormDrawerShell :open="open" :title="isCreate ? '新建采购入库单' : '编辑采购入库单'" description="表单字段由后端 headList + data 驱动。" :loading="loading" :error-message="errorMessage" @close="emit('close')">
    <div v-if="headList.length" class="form-grid"><DynamicFormField v-for="field in headList" :key="field.attr" :field="field" :form-data="formData as any" /></div>
    <template #header-actions><button class="brand-btn" data-action="save-submit" type="button" @click="handleSave">正式保存</button></template>
  </FormDrawerShell>
</template>
