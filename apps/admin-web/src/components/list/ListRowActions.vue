<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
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
const moreButton = ref<HTMLButtonElement | null>(null)
const moreMenu = ref<HTMLElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const sortedActions = computed(() => [...props.actions].sort((left, right) => left.sort - right.sort))
const primaryActions = computed(() => sortedActions.value.filter(item => item.showMode === 'PRIMARY'))
const moreActions = computed(() => sortedActions.value.filter(item => item.showMode !== 'PRIMARY'))

function emitAction(actionCode: string) {
  emit('action', { actionCode, row: props.row })
  isMoreOpen.value = false
}

function toggleMore() {
  isMoreOpen.value = !isMoreOpen.value
  if (!isMoreOpen.value || !moreButton.value) {
    return
  }

  const buttonRect = moreButton.value.getBoundingClientRect()
  const menuHeight = 128
  const top = buttonRect.bottom + 4 + menuHeight > window.innerHeight
    ? Math.max(8, buttonRect.top - menuHeight - 4)
    : buttonRect.bottom + 4
  menuStyle.value = {
    top: `${top}px`,
    right: `${Math.max(8, window.innerWidth - buttonRect.right)}px`,
  }
}

function closeMore() {
  isMoreOpen.value = false
}

function handleDocumentPointerdown(event: Event) {
  const target = event.target as Node | null
  if (!target || moreButton.value?.contains(target) || moreMenu.value?.contains(target)) {
    return
  }
  closeMore()
}

function handleDocumentFocusin(event: FocusEvent) {
  const target = event.target as Node | null
  if (!target || moreButton.value?.contains(target) || moreMenu.value?.contains(target)) {
    return
  }
  closeMore()
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMore()
    moreButton.value?.focus()
  }
}

function removeDocumentListeners() {
  document.removeEventListener('pointerdown', handleDocumentPointerdown)
  document.removeEventListener('focusin', handleDocumentFocusin)
  document.removeEventListener('keydown', handleDocumentKeydown)
}

watch(isMoreOpen, isOpen => {
  removeDocumentListeners()
  if (!isOpen) {
    return
  }
  document.addEventListener('pointerdown', handleDocumentPointerdown)
  document.addEventListener('focusin', handleDocumentFocusin)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(removeDocumentListeners)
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
        ref="moreButton"
        class="list-row-actions__button list-row-actions__button--more"
        data-testid="row-actions-more"
        type="button"
        @click="toggleMore"
      >
        更多
      </button>

    </div>

    <Teleport to="body">
      <div ref="moreMenu" v-if="isMoreOpen" class="list-row-actions__menu" :style="menuStyle">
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
    </Teleport>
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
  position: fixed;
  z-index: 1000;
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
