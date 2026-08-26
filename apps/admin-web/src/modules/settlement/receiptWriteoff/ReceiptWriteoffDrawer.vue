<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import BusinessDataSelectField from '../../../components/form/BusinessDataSelectField.vue'
import WriteOffSourceTables, { type WriteOffAllocation, type WriteOffSource } from '../../../components/form/WriteOffSourceTables.vue'
import type { BusinessSelectOption, BusinessSelectConfig } from '../../../components/list/types'
import { fetchReceiptWriteoffForm, fetchWriteOffAdvanceSources, fetchWriteOffReceivableSources, saveReceiptWriteoff } from './receiptWriteoffApi'

const props = defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const customerId = ref<string | number | null>(null)
const writeoffNo = ref('')
const writeoffDate = ref(Date.now())
const remark = ref('')
const advanceItems = ref<WriteOffSource[]>([])
const receivableItems = ref<WriteOffSource[]>([])
const allocations = ref<WriteOffAllocation[]>([])
const selecting = ref<'advance' | 'receivable' | null>(null)
const sourceOptions = ref<WriteOffSource[]>([])
const selectedSourceIds = ref<Array<string | number>>([])
const saving = ref(false)

const customerConfig: BusinessSelectConfig = { businessCode: 'CUSTOMER' }
const advanceTotal = computed(() => advanceItems.value.reduce((sum, item) => sum + item.thisWriteOffAmount, 0))
const receivableTotal = computed(() => receivableItems.value.reduce((sum, item) => sum + item.thisWriteOffAmount, 0))
const totalsMatch = computed(() => Math.abs(advanceTotal.value - receivableTotal.value) < 0.005)

function resetForm() {
  customerId.value = null
  writeoffNo.value = ''
  writeoffDate.value = Date.now()
  remark.value = ''
  advanceItems.value = []
  receivableItems.value = []
  allocations.value = []
}

async function loadForm() {
  resetForm()
  if (props.recordId !== undefined) return
  try {
    const response = await fetchReceiptWriteoffForm()
    const main = response.data?.main ?? response.data ?? {}
    writeoffNo.value = String(main.writeoffNo ?? '')
    writeoffDate.value = Number(main.writeoffDate ?? Date.now())
  } catch {
    ElMessage.error('核销单初始化失败，请关闭后重试')
  }
}

function handleCustomerSelected(option: BusinessSelectOption) {
  if (customerId.value !== option.id) {
    advanceItems.value = []; receivableItems.value = []; allocations.value = []
  }
  customerId.value = option.id
}

async function openSourceSelector(kind: 'advance' | 'receivable') {
  if (customerId.value === null) return
  const data = kind === 'advance'
    ? await fetchWriteOffAdvanceSources(customerId.value)
    : await fetchWriteOffReceivableSources(customerId.value)
  sourceOptions.value = data.map(item => ({ ...item, thisWriteOffAmount: item.remainingAmount }))
  selectedSourceIds.value = []
  selecting.value = kind
}

async function selectAdvance() {
  await openSourceSelector('advance')
  return []
}

async function selectReceivable() {
  await openSourceSelector('receivable')
  return []
}

function confirmSourceSelection() {
  const selected = sourceOptions.value.filter(item => selectedSourceIds.value.includes(item.id))
  if (selecting.value === 'advance') {
    advanceItems.value = [
      ...advanceItems.value,
      ...selected.filter(item => !advanceItems.value.some(row => row.id === item.id)),
    ]
  }
  if (selecting.value === 'receivable') {
    receivableItems.value = [
      ...receivableItems.value,
      ...selected.filter(item => !receivableItems.value.some(row => row.id === item.id)),
    ]
  }
  selecting.value = null
}

async function save() {
  if (customerId.value === null || !totalsMatch.value || allocations.value.length === 0) {
    ElMessage.error('请选择客户和来源单据，且预收与应收本次核销金额必须一致')
    return
  }
  saving.value = true
  try {
    await saveReceiptWriteoff({
      main: {},
      customerId: customerId.value,
      writeoffNo: writeoffNo.value,
      writeoffDate: writeoffDate.value,
      remark: remark.value,
      allocations: allocations.value,
    }, crypto.randomUUID())
    emit('saved')
    emit('close')
  } finally {
    saving.value = false
  }
}

watch(() => props.open, open => {
  if (open) {
    void loadForm()
  }
})
</script>

<template>
  <FormDrawerShell
    :open="open"
    description="选择同一客户的预收单据和应收单据，填写本次核销金额。"
    error-message=""
    :loading="false"
    title="新建客户收款核销"
    @close="emit('close')"
  >
    <section class="writeoff-drawer">
      <section class="writeoff-drawer__section">
        <h2>基础信息</h2>
        <div class="writeoff-drawer__grid">
          <el-form-item label="核销批次号">
            <el-input v-model="writeoffNo" disabled />
          </el-form-item>
          <el-form-item label="客户" required>
            <BusinessDataSelectField
              v-model="customerId"
              :config="customerConfig"
              data-field="customerId"
              @selected="handleCustomerSelected"
            />
          </el-form-item>
          <el-form-item label="核销日期" required>
            <el-date-picker v-model="writeoffDate" type="date" value-format="x" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="remark" />
          </el-form-item>
        </div>
      </section>
      <WriteOffSourceTables
        v-model:advance-items="advanceItems"
        v-model:receivable-items="receivableItems"
        :customer-id="customerId"
        :select-advance="selectAdvance"
        :select-receivable="selectReceivable"
        @update:allocations="allocations = $event"
      />
    </section>
    <template #header-actions><button class="brand-btn" :disabled="saving" type="button" @click="save">正式保存</button></template>
  </FormDrawerShell>
  <el-dialog
    :model-value="selecting !== null"
    :title="selecting === 'advance' ? '选择预收单据' : '选择应收单据'"
    width="760px"
    @update:model-value="(visible: boolean) => { if (!visible) selecting = null }"
  >
    <el-table :data="sourceOptions" @selection-change="(items: WriteOffSource[]) => selectedSourceIds = items.map((item: WriteOffSource) => item.id)">
      <el-table-column type="selection" width="50" />
      <el-table-column prop="code" label="单据编号" />
      <el-table-column prop="amount" label="单据金额" />
      <el-table-column prop="writtenOffAmount" label="已核销金额" />
      <el-table-column prop="remainingAmount" label="未核销金额" />
    </el-table>
    <template #footer>
      <el-button @click="selecting = null">取消</el-button>
      <el-button type="primary" @click="confirmSourceSelection">确定</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.writeoff-drawer {
  display: grid;
  align-content: start;
  align-self: start;
  height: fit-content;
  gap: 20px;
  padding: 0 8px 24px;
}

.writeoff-drawer__section {
  align-self: start;
  min-height: 0;
  height: fit-content;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.writeoff-drawer__section h2 {
  margin: 0 0 16px;
  font-size: 18px;
}

.writeoff-drawer__grid {
  display: grid;
  grid-template-columns: 1.1fr 1.1fr 1fr 1.4fr;
  gap: 0 16px;
  align-items: start;
}

.writeoff-drawer__section :deep(.el-form-item) {
  margin-bottom: 4px;
}

@media (max-width: 960px) {
  .writeoff-drawer__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
