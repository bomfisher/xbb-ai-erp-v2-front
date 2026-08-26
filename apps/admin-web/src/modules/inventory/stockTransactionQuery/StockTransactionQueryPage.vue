<script setup lang="ts">
import { reactive, ref } from 'vue'
import { post } from '@xbb-erp/api-sdk'

const queried = ref(false)
const loading = ref(false)
const rows = ref<Record<string, unknown>[]>([])

const form = reactive({
  startAt: '',
  endAt: '',
  warehouseId: undefined as number | undefined,
  skuId: undefined as number | undefined,
  categoryName: '',
  specification: '',
  sourceType: '',
})

const sourceTypeLabels: Record<string, string> = {
  PURCHASE_INBOUND: '采购入库',
  SALES_OUTBOUND: '销售出库',
  INBOUND: '入库',
  OUTBOUND: '出库',
}

async function search() {
  loading.value = true
  try {
    const data = await post<{ list: Record<string, unknown>[] }>(
      '/erp/v1/inventory/stockTransactionQuery/list',
      {
        corpid: 'demo-corp',
        userId: '115014265324309213',
        ...form,
        pageNum: 1,
        pageSize: 50,
      },
    )
    rows.value = data.list
    queried.value = true
  } finally {
    loading.value = false
  }
}

function reset() {
  Object.assign(form, {
    startAt: '',
    endAt: '',
    warehouseId: undefined,
    skuId: undefined,
    categoryName: '',
    specification: '',
    sourceType: '',
  })
  rows.value = []
  queried.value = false
}
</script>

<template>
  <div class="inventory-query-page">
    <el-card shadow="never">
      <template #header><span class="page-title">出入库流水查询</span></template>
      <el-form :model="form" inline label-width="90px">
        <el-form-item label="单据日期">
          <el-date-picker v-model="form.startAt" type="date" value-format="YYYY-MM-DDT00:00:00" />
          <span class="range-separator">至</span>
          <el-date-picker v-model="form.endAt" type="date" value-format="YYYY-MM-DDT23:59:59" />
        </el-form-item>
        <el-form-item label="仓库"><el-input-number v-model="form.warehouseId" :min="1" /></el-form-item>
        <el-form-item label="商品"><el-input-number v-model="form.skuId" :min="1" /></el-form-item>
        <el-form-item label="商品类别"><el-input v-model="form.categoryName" clearable /></el-form-item>
        <el-form-item label="规格型号"><el-input v-model="form.specification" clearable /></el-form-item>
        <el-form-item label="单据类型">
          <el-select v-model="form.sourceType" clearable>
            <el-option v-for="(label, value) in sourceTypeLabels" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="search">查询</el-button><el-button @click="reset">重置</el-button></el-form-item>
      </el-form>
    </el-card>

    <el-card v-if="queried" class="result-card" shadow="never">
      <div class="table-hint">右侧固定展示每条流水记账后的库存与成本余额。</div>
      <el-table v-loading="loading" :data="rows" stripe border class="transaction-table">
          <el-table-column prop="skuCode" label="商品编码" min-width="80" show-overflow-tooltip />
          <el-table-column prop="skuName" label="商品名称" min-width="90" show-overflow-tooltip />
          <el-table-column label="类型" min-width="72" show-overflow-tooltip><template #default="{ row }">{{ sourceTypeLabels[String(row.sourceType)] || row.sourceType }}</template></el-table-column>
          <el-table-column prop="sourceDocumentNo" label="单据编号" min-width="100" show-overflow-tooltip />
          <el-table-column prop="occurredAt" label="单据日期" min-width="110" show-overflow-tooltip />
          <el-table-column prop="warehouseName" label="仓库" min-width="78" show-overflow-tooltip />
          <el-table-column label="入库" header-align="center">
            <el-table-column prop="inboundQty" label="数量" min-width="64" />
            <el-table-column prop="inboundUnitCost" label="单位成本" min-width="76" />
            <el-table-column prop="inboundCost" label="成本" min-width="70" />
          </el-table-column>
          <el-table-column label="出库" header-align="center">
            <el-table-column prop="outboundQty" label="数量" min-width="64" />
            <el-table-column prop="outboundUnitCost" label="单位成本" min-width="76" />
            <el-table-column prop="outboundCost" label="成本" min-width="70" />
          </el-table-column>
          <el-table-column label="流水后余额" header-align="center">
            <el-table-column prop="qtyAfter" label="库存" min-width="68" />
            <el-table-column prop="unitCostAfter" label="平均成本" min-width="82" />
            <el-table-column prop="totalCostAfter" label="总成本" min-width="76" />
          </el-table-column>
      </el-table>
    </el-card>
    <el-card v-else shadow="never"><el-empty description="请设置筛选条件后查询流水" /></el-card>
  </div>
</template>

<style scoped>
.inventory-query-page { padding: 16px; background: var(--el-fill-color-light); min-height: 100%; }
.page-title { font-size: 16px; font-weight: 600; }
.result-card { margin-top: 16px; }
.range-separator { margin: 0 8px; color: var(--el-text-color-secondary); }
.table-hint { padding-bottom: 12px; color: var(--el-text-color-secondary); font-size: 13px; }
.transaction-table { width: 100%; font-size: 12px; }
.transaction-table :deep(.el-table__cell) { padding: 8px 4px; }
.transaction-table :deep(.cell) { padding: 0 4px; white-space: nowrap; }
</style>
