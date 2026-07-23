<script setup lang="ts">
import type { SelectedMenuLeaf } from '../types/menu'

defineProps<{
  selectedMenu: SelectedMenuLeaf | null
}>()
</script>

<template>
  <section class="menu-workspace">
    <template v-if="selectedMenu">
      <h1 class="menu-workspace__title">{{ selectedMenu.menuName }}</h1>
      <div class="menu-workspace__card">
        <p>routePath：{{ selectedMenu.routePath || '—' }}</p>
        <p>componentPath：{{ selectedMenu.componentPath || '—' }}</p>
      </div>
      <div class="menu-workspace__empty">页面内容待后续接入</div>
    </template>
    <template v-else>
      <div class="menu-workspace__empty">暂无页面内容</div>
    </template>
  </section>
</template>
