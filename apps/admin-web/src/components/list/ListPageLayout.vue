<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <section class="list-page">
    <slot />
  </section>
</template>
