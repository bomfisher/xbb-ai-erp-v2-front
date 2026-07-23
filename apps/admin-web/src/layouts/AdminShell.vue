<script setup lang="ts">
import { ref } from 'vue'
import AppTopbar from '../components/layout/AppTopbar.vue'
import AppSidebar from '../components/menu/AppSidebar.vue'
import MenuWorkspacePage from '../pages/MenuWorkspacePage.vue'
import { findFirstLeaf } from '../services/menu'
import type { MenuTreeNode, SelectedMenuLeaf } from '../types/menu'

const selectedMenu = ref<SelectedMenuLeaf | null>(null)
const activeMenuCode = ref('')

function handleMenuLoaded(nodes: MenuTreeNode[]) {
  const firstLeaf = findFirstLeaf(nodes)
  if (!selectedMenu.value && firstLeaf) {
    selectedMenu.value = firstLeaf
    activeMenuCode.value = firstLeaf.menuCode
  }
}

function handleLeafSelected(menu: SelectedMenuLeaf) {
  selectedMenu.value = menu
  activeMenuCode.value = menu.menuCode
}
</script>

<template>
  <div class="admin-shell">
    <AppSidebar
      class="admin-shell__sidebar"
      :active-menu-code="activeMenuCode"
      @menu-loaded="handleMenuLoaded"
      @select-leaf="handleLeafSelected"
    />
    <div class="admin-shell__main">
      <AppTopbar />
      <MenuWorkspacePage :selected-menu="selectedMenu" />
    </div>
  </div>
</template>
