<script setup lang="ts">
import type { ListButtonItem } from './types'

defineProps<{
  buttons: ListButtonItem[]
}>()
</script>

<template>
  <div class="action-row">
    <button
      v-for="button in buttons"
      :key="button.buttonCode"
      :class="button.buttonCode === 'ADD' ? 'brand-btn' : 'ghost-btn'"
      type="button"
    >
      {{ button.buttonName }}
    </button>
  </div>
</template>
