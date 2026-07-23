<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'

const props = defineProps<{
  node: MenuTreeNode
  level: number
  activeMenuCode?: string
  defaultExpanded?: boolean
}>()

const emit = defineEmits<{
  'select-leaf': [SelectedMenuLeaf]
}>()

const expanded = ref(props.defaultExpanded === true)
const hasChildren = computed(() => props.node.children.length > 0)
const isActive = computed(() => props.activeMenuCode === props.node.menuCode)

watch(
  () => props.defaultExpanded,
  (value) => {
    if (value) {
      expanded.value = true
    }
  },
  { immediate: true },
)

function handleClick() {
  if (hasChildren.value) {
    expanded.value = !expanded.value
    return
  }

  emit('select-leaf', {
    menuCode: props.node.menuCode,
    menuName: props.node.menuName,
    routePath: props.node.routePath,
    componentPath: props.node.componentPath,
  })
}
</script>

<template>
  <li
    class="menu-tree-node"
    :class="{
      'is-expanded': expanded,
      'has-children': hasChildren,
      'is-level-0': level === 0,
      'is-level-1': level === 1,
      'is-level-2': level >= 2,
    }"
  >
    <button
      type="button"
      class="menu-tree-button"
      :class="{
        'is-active': isActive,
        'is-group': hasChildren,
        'is-level-0': level === 0,
        'is-level-1': level === 1,
        'is-level-2': level >= 2,
      }"
      :style="{ paddingLeft: `${16 + level * 16}px` }"
      :data-menu-code="node.menuCode"
      @click="handleClick"
    >
      <span>{{ node.menuName }}</span>
      <span v-if="hasChildren">{{ expanded ? '−' : '+' }}</span>
    </button>

    <ul v-if="hasChildren && expanded" class="menu-tree-children">
      <MenuTreeNode
        v-for="child in node.children"
        :key="child.menuCode"
        :node="child"
        :level="level + 1"
        :active-menu-code="activeMenuCode"
        :default-expanded="false"
        @select-leaf="emit('select-leaf', $event)"
      />
    </ul>
  </li>
</template>
