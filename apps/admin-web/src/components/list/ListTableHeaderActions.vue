<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ListButtonItem } from './types'

const props = defineProps<{
  buttons: ListButtonItem[]
}>()

const emit = defineEmits<{
  action: [button: ListButtonItem]
}>()

const auditMenuOpen = ref(false)
const auditButton = computed(() => props.buttons.find(button => button.actionCode === 'AUDIT'))

function emitAuditAction(actionCode: 'AUDIT' | 'UNAUDIT') {
  if (auditButton.value) {
    emit('action', { ...auditButton.value, actionCode, buttonCode: actionCode })
  }
  auditMenuOpen.value = false
}
</script>

<template>
  <div class="action-row">
    <template v-for="button in buttons" :key="button.buttonCode">
      <div v-if="button.actionCode === 'AUDIT'" class="list-header-audit-action" @keydown.escape="auditMenuOpen = false">
        <button class="ghost-btn list-header-audit-action__primary" type="button" @click="emitAuditAction('AUDIT')">审核</button>
        <button
          class="ghost-btn list-header-audit-action__trigger"
          type="button"
          aria-label="审核更多操作"
          aria-haspopup="menu"
          :aria-expanded="auditMenuOpen"
          @click="auditMenuOpen = !auditMenuOpen"
        >
          <span aria-hidden="true">⌄</span>
        </button>
        <div v-if="auditMenuOpen" class="list-header-audit-action__menu" role="menu">
          <button type="button" role="menuitem" @click="emitAuditAction('UNAUDIT')">反审核</button>
        </div>
      </div>
      <button
        v-else-if="button.actionCode !== 'UNAUDIT' || !auditButton"
        :class="button.buttonCode === 'ADD' ? 'brand-btn' : 'ghost-btn'"
        type="button"
        @click="emit('action', button)"
      >
        {{ button.buttonName }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.list-header-audit-action {
  position: relative;
  display: inline-flex;
}

.list-header-audit-action__primary {
  border-radius: 6px 0 0 6px;
}

.list-header-audit-action__trigger {
  min-width: 30px;
  padding: 0 8px;
  border-left: 1px solid #d9e1ed;
  border-radius: 0 6px 6px 0;
}

.list-header-audit-action__menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 3;
  min-width: 88px;
  padding: 4px;
  border: 1px solid #d9e1ed;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 6px 16px rgb(15 23 42 / 16%);
}

.list-header-audit-action__menu button {
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #334155;
  text-align: left;
  cursor: pointer;
}

.list-header-audit-action__menu button:hover,
.list-header-audit-action__menu button:focus-visible {
  background: #f1f5f9;
  outline: none;
}

.list-header-audit-action button:focus-visible {
  outline: 2px solid #409eff;
  outline-offset: 2px;
}
</style>
