<script setup lang="ts">
import { computed, onBeforeUnmount, useSlots, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
  description: string
  loading: boolean
  errorMessage: string
}>()

const emit = defineEmits<{
  close: []
}>()

const slots = useSlots()
const hasHeaderActions = computed(() => Boolean(slots['header-actions']))
const previousBodyOverflow = document.body.style.overflow

watch(
  () => props.open,
  open => {
    document.body.style.overflow = open ? 'hidden' : previousBodyOverflow
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
})
</script>

<template>
  <div v-if="open" class="form-drawer">
    <button class="form-drawer__backdrop" type="button" @click="emit('close')" />
    <aside class="form-drawer__panel" aria-label="公共全屏表单弹窗">
      <header class="form-drawer__header">
        <div class="section-head">
          <h2>{{ title }}</h2>
          <p>{{ description }}</p>
        </div>
        <div class="form-drawer__header-actions">
          <slot v-if="hasHeaderActions" name="header-actions" />
          <button class="ghost-btn form-drawer__cancel" type="button" @click="emit('close')">关闭</button>
        </div>
      </header>

      <div v-if="loading" class="form-drawer__state">新建页加载中</div>
      <div v-else-if="errorMessage" class="form-drawer__state">{{ errorMessage }}</div>
      <div v-else class="form-drawer__body">
        <slot />
      </div>
    </aside>
  </div>
</template>
