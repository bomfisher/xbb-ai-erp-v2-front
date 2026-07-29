<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ListRowActionItem } from './types'

type ListRow = {
  id: number | string
  [key: string]: unknown
}

const props = defineProps<{
  row: ListRow
  actions: ListRowActionItem[]
}>()

const emit = defineEmits<{
  action: [{ actionCode: string; row: ListRow }]
}>()

const isMoreOpen = ref(false)

const sortedActions = computed(() => [...props.actions].sort((left, right) => left.sort - right.sort))
const primaryActions = computed(() => sortedActions.value.filter(item => item.showMode === 'PRIMARY'))
const moreActions = computed(() => sortedActions.value.filter(item => item.showMode !== 'PRIMARY'))

function emitAction(actionCode: string) {
  emit('action', { actionCode, row: props.row })
  isMoreOpen.value = false
}

function toggleMore() {
  isMoreOpen.value = !isMoreOpen.value
}
</script>

<template>
  <div class="list-row-actions">
    <button
      v-for="action in primaryActions"
      :key="action.actionCode"
      :data-row-action="action.actionCode"
      class="list-row-actions__button list-row-actions__button--primary"
      type="button"
      @click="emitAction(action.actionCode)"
    >
      {{ action.actionName }}
    </button>

    <div v-if="moreActions.length > 0" class="list-row-actions__more">
      <button
        class="list-row-actions__button list-row-actions__button--more"
        data-testid="row-actions-more"
        type="button"
        @click="toggleMore"
      >
        更多
      </button>

      <div v-if="isMoreOpen" class="list-row-actions__menu">
        <button
          v-for="action in moreActions"
          :key="action.actionCode"
          :data-row-action="action.actionCode"
          class="list-row-actions__menu-item"
          type="button"
          @click="emitAction(action.actionCode)"
        >
          {{ action.actionName }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.list-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.list-row-actions__button,
.list-row-actions__menu-item {
  border: 1px solid #d9d9d9;
  background: #fff;
  color: #1f2329;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  line-height: 20px;
  padding: 4px 12px;
}

.list-row-actions__button--primary {
  color: #1677ff;
  border-color: #91caff;
}

.list-row-actions__more {
  position: relative;
}

.list-row-actions__menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-width: 88px;
  padding: 4px;
  border: 1px solid #e5e6eb;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 6px 16px rgb(31 35 41 / 12%);
}

.list-row-actions__menu-item {
  border: 0;
  text-align: left;
}
</style>
