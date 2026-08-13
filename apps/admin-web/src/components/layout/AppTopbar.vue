<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
}>(), {
  title: '管理后台',
})
</script>

<template>
  <header class="app-topbar">
    <div class="app-topbar__title">{{ title }}</div>
    <div class="app-topbar__meta">管理后台</div>
  </header>
</template>
