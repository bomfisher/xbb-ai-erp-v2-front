<script setup lang="ts">
defineProps<{
  page: number
  count: number
  hasLeft: boolean
  hasRight: boolean
}>()

const emit = defineEmits<{
  previous: []
  next: []
}>()
</script>

<template>
  <section class="list-page__pagination pagination-card" data-testid="list-pagination">
    <span class="muted-text">当前展示第 {{ page }} 页 / 共 {{ count }} 页</span>
    <div class="action-row list-page__page-actions">
      <button class="ghost-btn" type="button" :disabled="!hasLeft" @click="emit('previous')">上一页</button>
      <button class="ghost-btn" type="button" :disabled="!hasRight" @click="emit('next')">下一页</button>
    </div>
  </section>
</template>
