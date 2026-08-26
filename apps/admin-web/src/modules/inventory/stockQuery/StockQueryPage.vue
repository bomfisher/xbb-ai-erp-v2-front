<script setup lang="ts">
import { reactive, ref } from 'vue'
import { queryStock, type StockRow } from './stockQueryApi'

const queried = ref(false)
const loading = ref(false)
const rows = ref<StockRow[]>([])
const total = ref(0)
const form = reactive({ categoryName: '', specification: '', minQty: undefined as number | undefined, maxQty: undefined as number | undefined, minAvailableQty: undefined as number | undefined, maxAvailableQty: undefined as number | undefined, showZero: 0, showDisabled: 0 })

async function search(pageNum = 1) {
  loading.value = true
  try {
    const result = await queryStock({ ...form, pageNum, pageSize: 20 })
    rows.value = result.list
    total.value = result.pageHelper.count
    queried.value = true
  } finally { loading.value = false }
}

function reset() { Object.assign(form, { categoryName: '', specification: '', minQty: undefined, maxQty: undefined, minAvailableQty: undefined, maxAvailableQty: undefined, showZero: 0, showDisabled: 0 }); rows.value = []; total.value = 0; queried.value = false }
</script>

<template>
  <div class="inventory-query-page">
    <el-card shadow="never">
      <template #header><span class="page-title">库存查询</span></template>
      <el-form :model="form" inline label-width="90px">
        <el-form-item label="商品类别"><el-input v-model="form.categoryName" clearable /></el-form-item>
        <el-form-item label="规格型号"><el-input v-model="form.specification" clearable /></el-form-item>
        <el-form-item label="即时库存"><el-input-number v-model="form.minQty" :min="0" /> <span class="range-separator">至</span> <el-input-number v-model="form.maxQty" :min="0" /></el-form-item>
        <el-form-item label="可用库存"><el-input-number v-model="form.minAvailableQty" :min="0" /> <span class="range-separator">至</span> <el-input-number v-model="form.maxAvailableQty" :min="0" /></el-form-item>
        <el-form-item><el-checkbox v-model="form.showZero" :true-value="1" :false-value="0">显示零库存</el-checkbox><el-checkbox v-model="form.showDisabled" :true-value="1" :false-value="0">显示已禁用</el-checkbox></el-form-item>
        <el-form-item><el-button type="primary" @click="search()">查询</el-button><el-button @click="reset">重置</el-button></el-form-item>
      </el-form>
    </el-card>
    <el-card v-if="queried" class="result-card" shadow="never"><el-table v-loading="loading" :data="rows" stripe border><el-table-column prop="categoryName" label="商品类别" min-width="110" /><el-table-column prop="skuCode" label="商品编码" min-width="120" /><el-table-column prop="skuName" label="商品名称" min-width="140" /><el-table-column prop="specification" label="规格型号" min-width="120" /><el-table-column prop="warehouseName" label="仓库" min-width="120" /><el-table-column prop="qty" label="即时库存" width="110" /><el-table-column prop="availableQty" label="可用库存" width="110" /><el-table-column prop="totalCost" label="库存总成本" width="130" /><el-table-column prop="unitCost" label="单位成本" width="110" /></el-table><div class="result-footer">共 {{ total }} 条</div></el-card>
    <el-card v-else shadow="never"><el-empty description="请设置筛选条件后查询库存" /></el-card>
  </div>
</template>

<style scoped>
.inventory-query-page { padding: 16px; background: var(--el-fill-color-light); min-height: 100%; }
.page-title { font-size: 16px; font-weight: 600; }
.result-card { margin-top: 16px; }
.range-separator { margin: 0 8px; color: var(--el-text-color-secondary); }
.result-footer { padding-top: 12px; color: var(--el-text-color-secondary); }
</style>
