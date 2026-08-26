<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

withDefaults(defineProps<{
  title?: string
}>(), {
  title: '管理后台',
})

const route = useRoute()
const router = useRouter()
const isApprovalCenter = computed(() => route.path === '/management/approval/list')

async function openApprovalCenter() {
  if (!isApprovalCenter.value) {
    await router.push('/management/approval/list')
  }
}
</script>

<template>
  <header class="app-topbar">
    <div class="app-topbar__title">{{ title }}</div>
    <div class="app-topbar__center">
      <button
        type="button"
        class="app-topbar__approval-entry"
        :class="{ 'is-active': isApprovalCenter }"
        :aria-current="isApprovalCenter ? 'page' : undefined"
        @click="openApprovalCenter"
      >
        审批中心
      </button>
    </div>
    <div class="app-topbar__meta">管理后台</div>
  </header>
</template>
