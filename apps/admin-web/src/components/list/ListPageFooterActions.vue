<script setup lang="ts">
import type { ListButtonItem } from './types'

defineProps<{
  buttons: ListButtonItem[]
}>()
</script>

<template>
  <div v-if="buttons.length > 0" class="action-row list-page__footer-actions">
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
