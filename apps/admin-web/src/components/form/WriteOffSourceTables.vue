<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Delete, Plus } from '@element-plus/icons-vue'

export type WriteOffSource = {
  id: string | number
  code: string
  date?: string
  amount: number
  writtenOffAmount: number
  remainingAmount: number
  thisWriteOffAmount: number
  remark?: string
}

export type WriteOffAllocation = {
  receiptId: string | number
  receivableId: string | number
  amount: number
}

const props = defineProps<{
  customerId?: string | number | null
  advanceItems: WriteOffSource[]
  receivableItems: WriteOffSource[]
  selectAdvance: () => Promise<WriteOffSource[]>
  selectReceivable: () => Promise<WriteOffSource[]>
}>()

const emit = defineEmits<{
  'update:advanceItems': [items: WriteOffSource[]]
  'update:receivableItems': [items: WriteOffSource[]]
  'update:allocations': [items: WriteOffAllocation[]]
}>()

const loading = ref(false)
const advanceTotal = computed(() => props.advanceItems.reduce((total, item) => total + item.thisWriteOffAmount, 0))
const receivableTotal = computed(() => props.receivableItems.reduce((total, item) => total + item.thisWriteOffAmount, 0))
const totalsMatch = computed(() => Math.abs(advanceTotal.value - receivableTotal.value) < 0.005)
const canSelect = computed(() => props.customerId !== null && props.customerId !== undefined && props.customerId !== '')

function clampAmount(item: WriteOffSource) {
  item.thisWriteOffAmount = Math.max(0, Math.min(Number(item.thisWriteOffAmount) || 0, item.remainingAmount))
}

function removeAdvance(index: number) {
  emit('update:advanceItems', props.advanceItems.filter((_, itemIndex) => itemIndex !== index))
}

function removeReceivable(index: number) {
  emit('update:receivableItems', props.receivableItems.filter((_, itemIndex) => itemIndex !== index))
}

async function addSources(kind: 'advance' | 'receivable') {
  if (!canSelect.value || loading.value) return
  loading.value = true
  try {
    const selected = kind === 'advance' ? await props.selectAdvance() : await props.selectReceivable()
    const existing = kind === 'advance' ? props.advanceItems : props.receivableItems
    const items = [...existing, ...selected.filter(candidate => !existing.some(item => item.id === candidate.id))]
    if (kind === 'advance') emit('update:advanceItems', items)
    else emit('update:receivableItems', items)
  } finally {
    loading.value = false
  }
}

function allocate() {
  const advances = props.advanceItems.map(item => ({ ...item, available: item.thisWriteOffAmount }))
  const receivables = props.receivableItems.map(item => ({ ...item, available: item.thisWriteOffAmount }))
  const allocations: WriteOffAllocation[] = []
  let advanceIndex = 0
  let receivableIndex = 0
  while (advanceIndex < advances.length && receivableIndex < receivables.length) {
    const advance = advances[advanceIndex]
    const receivable = receivables[receivableIndex]
    const amount = Math.min(advance.available, receivable.available)
    if (amount > 0) allocations.push({ receiptId: advance.id, receivableId: receivable.id, amount })
    advance.available -= amount
    receivable.available -= amount
    if (advance.available < 0.005) advanceIndex += 1
    if (receivable.available < 0.005) receivableIndex += 1
  }
  emit('update:allocations', allocations)
}

watch([advanceTotal, receivableTotal], allocate, { immediate: true })
</script>

<template>
  <section class="writeoff-source-tables">
    <p v-if="!canSelect" class="writeoff-source-tables__hint">请先选择客户，再选择预收单据和应收单据。</p>
    <div class="writeoff-source-tables__section">
      <div class="writeoff-source-tables__heading"><h3>预收单据</h3><el-button :disabled="!canSelect" :icon="Plus" @click="addSources('advance')">选择预收单</el-button></div>
      <el-table :data="advanceItems" border>
        <el-table-column prop="code" label="单据编号" min-width="160" />
        <el-table-column prop="remainingAmount" label="未核销金额" min-width="120" />
        <el-table-column label="本次核销金额" min-width="160"><template #default="{ row }"><el-input-number v-model="row.thisWriteOffAmount" :max="row.remainingAmount" :min="0" :precision="2" @change="clampAmount(row as WriteOffSource)" /></template></el-table-column>
        <el-table-column label="操作" width="80"><template #default="{ $index }"><el-button :icon="Delete" text type="danger" @click="removeAdvance($index)" /></template></el-table-column>
      </el-table>
    </div>
    <div class="writeoff-source-tables__section">
      <div class="writeoff-source-tables__heading"><h3>应收单据</h3><el-button :disabled="!canSelect" :icon="Plus" @click="addSources('receivable')">选择应收单</el-button></div>
      <el-table :data="receivableItems" border>
        <el-table-column prop="code" label="单据编号" min-width="160" />
        <el-table-column prop="remainingAmount" label="未核销金额" min-width="120" />
        <el-table-column label="本次核销金额" min-width="160"><template #default="{ row }"><el-input-number v-model="row.thisWriteOffAmount" :max="row.remainingAmount" :min="0" :precision="2" @change="clampAmount(row as WriteOffSource)" /></template></el-table-column>
        <el-table-column label="操作" width="80"><template #default="{ $index }"><el-button :icon="Delete" text type="danger" @click="removeReceivable($index)" /></template></el-table-column>
      </el-table>
    </div>
    <p :class="['writeoff-source-tables__total', { 'writeoff-source-tables__total--error': !totalsMatch }]">预收本次核销：{{ advanceTotal.toFixed(2) }}；应收本次核销：{{ receivableTotal.toFixed(2) }}<span v-if="!totalsMatch">，两边金额必须一致</span></p>
  </section>
</template>

<style scoped>
.writeoff-source-tables { display: grid; gap: 16px; }
.writeoff-source-tables__section { display: grid; gap: 8px; }
.writeoff-source-tables__heading { display: flex; align-items: center; justify-content: flex-start; gap: 16px; }
.writeoff-source-tables__heading h3 { margin: 0; font-size: 16px; }
.writeoff-source-tables__hint { margin: 0; color: #64748b; }
.writeoff-source-tables__total { margin: 0; color: #334155; font-weight: 600; }
.writeoff-source-tables__total--error { color: #dc2626; }
</style>
