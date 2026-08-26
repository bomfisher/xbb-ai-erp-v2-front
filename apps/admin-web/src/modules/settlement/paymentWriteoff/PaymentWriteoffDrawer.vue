<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import BusinessDataSelectField from '../../../components/form/BusinessDataSelectField.vue'
import type { BusinessSelectConfig, BusinessSelectOption } from '../../../components/list/types'
import {
  fetchPaymentWriteoffAdvanceSources,
  fetchPaymentWriteoffPayableSources,
  savePaymentWriteoff,
  type PaymentWriteoffSource,
} from './paymentWriteoffApi'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const supplierId = ref<string | number | null>(null)
const remark = ref('')
const advanceItems = ref<Array<PaymentWriteoffSource & { thisWriteOffAmount: number }>>([])
const payableItems = ref<Array<PaymentWriteoffSource & { thisWriteOffAmount: number }>>([])
const selecting = ref<'advance' | 'payable' | null>(null)
const sourceOptions = ref<Array<PaymentWriteoffSource & { thisWriteOffAmount: number }>>([])
const selectedSourceIds = ref<Array<string | number>>([])
const saving = ref(false)
const supplierConfig: BusinessSelectConfig = { businessCode: 'SUPPLIER' }
const advanceTotal = computed(() => advanceItems.value.reduce((total, item) => total + item.thisWriteOffAmount, 0))
const payableTotal = computed(() => payableItems.value.reduce((total, item) => total + item.thisWriteOffAmount, 0))
const totalsMatch = computed(() => Math.abs(advanceTotal.value - payableTotal.value) < 0.005)

function resetForm() {
  supplierId.value = null
  remark.value = ''
  advanceItems.value = []
  payableItems.value = []
  selecting.value = null
}

function handleSupplierSelected(option: BusinessSelectOption) {
  if (supplierId.value !== option.id) {
    advanceItems.value = []
    payableItems.value = []
  }
  supplierId.value = option.id
}

async function openSourceSelector(kind: 'advance' | 'payable') {
  if (supplierId.value === null) {
    return
  }
  const sources = kind === 'advance'
    ? await fetchPaymentWriteoffAdvanceSources(supplierId.value)
    : await fetchPaymentWriteoffPayableSources(supplierId.value)
  sourceOptions.value = sources.map(source => ({ ...source, thisWriteOffAmount: source.remainingAmount }))
  selectedSourceIds.value = []
  selecting.value = kind
}

function confirmSourceSelection() {
  const selected = sourceOptions.value.filter(source => selectedSourceIds.value.includes(source.id))
  if (selecting.value === 'advance') {
    advanceItems.value = [...advanceItems.value, ...selected.filter(source => !advanceItems.value.some(item => item.id === source.id))]
  }
  if (selecting.value === 'payable') {
    payableItems.value = [...payableItems.value, ...selected.filter(source => !payableItems.value.some(item => item.id === source.id))]
  }
  selecting.value = null
}

function clampAmount(item: Record<string, unknown>) {
  const remainingAmount = Number(item.remainingAmount ?? 0)
  item.thisWriteOffAmount = Math.max(0, Math.min(Number(item.thisWriteOffAmount) || 0, remainingAmount))
}

function removeSource(kind: 'advance' | 'payable', index: number) {
  if (kind === 'advance') {
    advanceItems.value = advanceItems.value.filter((_, itemIndex) => itemIndex !== index)
    return
  }
  payableItems.value = payableItems.value.filter((_, itemIndex) => itemIndex !== index)
}

function allocations() {
  const advances = advanceItems.value.map(item => ({ ...item, available: item.thisWriteOffAmount }))
  const payables = payableItems.value.map(item => ({ ...item, available: item.thisWriteOffAmount }))
  const result: Array<{ paymentId: string | number; payableId: string | number; amount: number }> = []
  let advanceIndex = 0
  let payableIndex = 0
  while (advanceIndex < advances.length && payableIndex < payables.length) {
    const amount = Math.min(advances[advanceIndex].available, payables[payableIndex].available)
    if (amount > 0) result.push({ paymentId: advances[advanceIndex].id, payableId: payables[payableIndex].id, amount })
    advances[advanceIndex].available -= amount
    payables[payableIndex].available -= amount
    if (advances[advanceIndex].available < 0.005) advanceIndex += 1
    if (payables[payableIndex].available < 0.005) payableIndex += 1
  }
  return result
}

async function save() {
  if (supplierId.value === null || !totalsMatch.value || allocations().length === 0) {
    ElMessage.error('请选择供应商、预付款和应付款，且两边本次核销金额必须一致')
    return
  }
  saving.value = true
  try {
    await savePaymentWriteoff({
      supplierId: supplierId.value,
      writeoffDate: Date.now(),
      remark: remark.value,
      allocations: allocations(),
    }, crypto.randomUUID())
    emit('saved')
    emit('close')
  } finally {
    saving.value = false
  }
}

watch(() => props.open, open => {
  if (open) resetForm()
})
</script>

<template>
  <FormDrawerShell :open="open" title="新建供应商付款核销" description="选择同一供应商的预付款与应付款，填写本次核销金额。" error-message="" :loading="false" @close="emit('close')">
    <section class="payment-writeoff-drawer">
      <section class="payment-writeoff-drawer__section">
        <el-form-item label="供应商" required>
          <BusinessDataSelectField v-model="supplierId" :config="supplierConfig" data-field="supplierId" @selected="handleSupplierSelected" />
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="remark" /></el-form-item>
      </section>
      <section class="payment-writeoff-drawer__section">
        <div class="payment-writeoff-drawer__heading"><h2>预付款</h2><el-button :disabled="supplierId === null" @click="openSourceSelector('advance')">选择预付款</el-button></div>
        <el-table :data="advanceItems" border><el-table-column prop="code" label="单据编号" /><el-table-column prop="remainingAmount" label="未核销金额" /><el-table-column label="本次核销金额"><template #default="{ row }"><el-input-number v-model="row.thisWriteOffAmount" :min="0" :max="row.remainingAmount" :precision="2" @change="clampAmount(row)" /></template></el-table-column><el-table-column label="操作"><template #default="{ $index }"><el-button text type="danger" @click="removeSource('advance', $index)">删除</el-button></template></el-table-column></el-table>
      </section>
      <section class="payment-writeoff-drawer__section">
        <div class="payment-writeoff-drawer__heading"><h2>应付款</h2><el-button :disabled="supplierId === null" @click="openSourceSelector('payable')">选择应付款</el-button></div>
        <el-table :data="payableItems" border><el-table-column prop="code" label="单据编号" /><el-table-column prop="remainingAmount" label="未核销金额" /><el-table-column label="本次核销金额"><template #default="{ row }"><el-input-number v-model="row.thisWriteOffAmount" :min="0" :max="row.remainingAmount" :precision="2" @change="clampAmount(row)" /></template></el-table-column><el-table-column label="操作"><template #default="{ $index }"><el-button text type="danger" @click="removeSource('payable', $index)">删除</el-button></template></el-table-column></el-table>
      </section>
      <p :class="['payment-writeoff-drawer__total', { 'payment-writeoff-drawer__total--error': !totalsMatch }]">预付款本次核销：{{ advanceTotal.toFixed(2) }}；应付款本次核销：{{ payableTotal.toFixed(2) }}<span v-if="!totalsMatch">，两边金额必须一致</span></p>
    </section>
    <template #header-actions><button class="brand-btn" :disabled="saving" type="button" @click="save">正式保存</button></template>
  </FormDrawerShell>
  <el-dialog :model-value="selecting !== null" :title="selecting === 'advance' ? '选择预付款' : '选择应付款'" width="760px" @update:model-value="(visible: boolean) => { if (!visible) selecting = null }">
    <el-table :data="sourceOptions" @selection-change="(items: PaymentWriteoffSource[]) => selectedSourceIds = items.map(item => item.id)"><el-table-column type="selection" width="50" /><el-table-column prop="code" label="单据编号" /><el-table-column prop="amount" label="单据金额" /><el-table-column prop="writtenOffAmount" label="已核销金额" /><el-table-column prop="remainingAmount" label="未核销金额" /></el-table>
    <template #footer><el-button @click="selecting = null">取消</el-button><el-button type="primary" @click="confirmSourceSelection">确定</el-button></template>
  </el-dialog>
</template>

<style scoped>
.payment-writeoff-drawer { display: grid; gap: 16px; padding: 0 8px 24px; }
.payment-writeoff-drawer__section { display: grid; gap: 12px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px; }
.payment-writeoff-drawer__heading { display: flex; align-items: center; gap: 16px; }
.payment-writeoff-drawer__heading h2 { margin: 0; font-size: 18px; }
.payment-writeoff-drawer__total { margin: 0; color: #334155; font-weight: 600; }
.payment-writeoff-drawer__total--error { color: #dc2626; }
</style>
