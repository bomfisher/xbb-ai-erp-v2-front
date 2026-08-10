<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { pageRegistry } from '../pageRegistry'
import type { SelectedMenuLeaf } from '../types/menu'

const props = defineProps<{
  selectedMenu: SelectedMenuLeaf | null
}>()

const registeredComponentPath = computed(() =>
  props.selectedMenu?.componentPath?.replace(/^\/+/, ''),
)

const hasRegisteredPage = computed(() => {
  const componentPath = registeredComponentPath.value
  return componentPath != null && componentPath in pageRegistry
})
</script>

<template>
  <section class="menu-workspace">
    <template v-if="selectedMenu">
      <h1 class="menu-workspace__title">{{ selectedMenu.menuName }}</h1>
      <div v-if="hasRegisteredPage" class="menu-workspace__page">
        <RouterView />
      </div>
      <template v-else>
        <div class="menu-workspace__card">
          <p>routePath：{{ selectedMenu.routePath || '—' }}</p>
          <p>componentPath：{{ selectedMenu.componentPath || '—' }}</p>
        </div>
        <div class="menu-workspace__empty">页面内容待后续接入</div>
      </template>
    </template>
    <template v-else>
      <div class="menu-workspace__empty">暂无页面内容</div>
    </template>
  </section>
</template>
