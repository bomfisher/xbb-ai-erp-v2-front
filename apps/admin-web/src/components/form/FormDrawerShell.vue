<script setup lang="ts">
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
</script>

<template>
  <div v-if="open" class="form-drawer">
    <button class="form-drawer__backdrop" type="button" @click="emit('close')" />
    <aside class="form-drawer__panel" aria-label="公共抽屉壳">
      <header class="form-drawer__header">
        <div class="section-head">
          <h2>{{ title }}</h2>
          <p>{{ description }}</p>
        </div>
        <button class="ghost-btn form-drawer__cancel" type="button" @click="emit('close')">关闭</button>
      </header>

      <div v-if="loading" class="form-drawer__state">新建页加载中</div>
      <div v-else-if="errorMessage" class="form-drawer__state">{{ errorMessage }}</div>
      <div v-else class="form-drawer__body">
        <slot />
      </div>

      <footer v-if="!props.loading && !props.errorMessage" class="form-drawer__footer">
        <button class="ghost-btn form-drawer__cancel" type="button" @click="emit('close')">取消</button>
      </footer>
    </aside>
  </div>
</template>
