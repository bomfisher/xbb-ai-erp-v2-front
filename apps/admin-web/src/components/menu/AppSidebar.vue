<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchMenuTree } from '../../services/menu'
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'
import MenuTree from './MenuTree.vue'

const props = defineProps<{
  activeMenuCode?: string
}>()

const emit = defineEmits<{
  'menu-loaded': [MenuTreeNode[]]
  'select-leaf': [SelectedMenuLeaf]
}>()

const loading = ref(true)
const errorMessage = ref('')
const nodes = ref<MenuTreeNode[]>([])

async function loadMenus() {
  loading.value = true
  errorMessage.value = ''

  try {
    nodes.value = await fetchMenuTree()
    emit('menu-loaded', nodes.value)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '菜单加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(loadMenus)
</script>

<template>
  <aside class="app-sidebar app-sidebar--sticky">
    <div v-if="loading" class="sidebar-state">菜单加载中</div>
    <div v-else-if="errorMessage" class="sidebar-state">
      <p>{{ errorMessage }}</p>
      <button type="button" @click="loadMenus">重试</button>
    </div>
    <div v-else-if="!nodes.length" class="sidebar-state">暂无菜单</div>
    <MenuTree
      v-else
      :nodes="nodes"
      :active-menu-code="props.activeMenuCode"
      @select-leaf="emit('select-leaf', $event)"
    />
  </aside>
</template>
