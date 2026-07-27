<script setup lang="ts">
import type { ListButtonItem } from './types'

defineProps<{
  buttons: ListButtonItem[]
}>()
</script>

<template>
  <div class="action-row customer-list-page__hero-actions">
    <button
      v-for="button in buttons"
      :key="button.buttonCode"
      :class="button.buttonCode === 'EXPORT' ? 'ghost-btn' : 'brand-btn'"
      type="button"
    >
      {{ button.buttonName }}
    </button>
  </div>
</template>
