<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppTopbar from '../components/layout/AppTopbar.vue'
import AppSidebar from '../components/menu/AppSidebar.vue'
import MenuWorkspacePage from '../pages/MenuWorkspacePage.vue'
import { findFirstLeaf, findLeafByRoutePath } from '../services/menu'
import type { MenuTreeNode, SelectedMenuLeaf } from '../types/menu'

const route = useRoute()
const router = useRouter()
const selectedMenu = ref<SelectedMenuLeaf | null>(null)
const activeMenuCode = ref('')
const menuNodes = ref<MenuTreeNode[]>([])

function syncSelectedMenuByRoute() {
  const matchedLeaf = findLeafByRoutePath(menuNodes.value, route.path)
  if (matchedLeaf) {
    selectedMenu.value = matchedLeaf
    activeMenuCode.value = matchedLeaf.menuCode
    return
  }

  if (route.path === '/management/approval/list') {
    selectedMenu.value = {
      menuCode: 'APPROVAL_CENTER',
      menuName: '审批中心',
      routePath: '/management/approval/list',
      componentPath: 'management/approval/list',
    }
    activeMenuCode.value = ''
    return
  }

  const firstLeaf = findFirstLeaf(menuNodes.value)
  if (!selectedMenu.value && firstLeaf) {
    selectedMenu.value = firstLeaf
    activeMenuCode.value = firstLeaf.menuCode
  }
}

function handleMenuLoaded(nodes: MenuTreeNode[]) {
  menuNodes.value = nodes
  syncSelectedMenuByRoute()
}

async function handleLeafSelected(menu: SelectedMenuLeaf) {
  selectedMenu.value = menu
  activeMenuCode.value = menu.menuCode
  if (menu.routePath && menu.routePath !== route.path) {
    await router.push(menu.routePath)
  }
}

watch(() => route.path, syncSelectedMenuByRoute)
onMounted(syncSelectedMenuByRoute)

const routeViewKey = computed(() => selectedMenu.value?.routePath ?? route.path)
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
      <AppTopbar :title="selectedMenu?.menuName" />
      <MenuWorkspacePage :key="routeViewKey" :selected-menu="selectedMenu" />
    </div>
  </div>
</template>
