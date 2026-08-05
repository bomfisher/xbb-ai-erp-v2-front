<script setup lang="ts">
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import type { SkuSupplierRelationHistoryItem } from './skuSupplierRelation'

const props = defineProps<{
  open: boolean
  rows: SkuSupplierRelationHistoryItem[]
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <FormDrawerShell
    :open="open"
    title="关系历史"
    description="查看关系条款与状态变更历史。"
    :loading="false"
    :error-message="''"
    @close="emit('close')"
  >
    <div class="sku-supplier-relation-history-drawer">
      <div v-if="rows.length === 0">暂无历史记录</div>
      <ul v-else>
        <li v-for="row in rows" :key="row.id">
          {{ row.operateType ?? '未知动作' }} / {{ row.operateTime ?? '—' }}
        </li>
      </ul>
    </div>
  </FormDrawerShell>
</template>
