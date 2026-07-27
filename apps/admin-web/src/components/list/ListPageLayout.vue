<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <section class="customer-list-page">
    <section class="customer-list-page__hero page-hero">
      <div class="section-head">
        <h2>{{ title }}</h2>
        <p>{{ description }}</p>
      </div>
      <slot name="footer-actions" />
    </section>

    <slot />
  </section>
</template>
