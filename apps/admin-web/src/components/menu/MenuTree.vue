<script setup lang="ts">
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'
import MenuTreeNodeItem from './MenuTreeNode.vue'

defineProps<{
  nodes: MenuTreeNode[]
  activeMenuCode?: string
}>()

const emit = defineEmits<{
  'select-leaf': [SelectedMenuLeaf]
}>()
</script>

<template>
  <ul class="menu-tree">
    <MenuTreeNodeItem
      v-for="(node, index) in nodes"
      :key="node.menuCode"
      :node="node"
      :level="0"
      :active-menu-code="activeMenuCode"
      :default-expanded="index === 0"
      @select-leaf="emit('select-leaf', $event)"
    />
  </ul>
</template>
