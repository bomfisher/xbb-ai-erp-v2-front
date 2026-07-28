<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import DynamicFormSection from '../../../components/form/DynamicFormSection.vue'
import type { SaveItemPayload } from '../../../components/list/types'
import { fetchCustomerCreatePayload } from './customerCreate'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const loading = ref(false)
const errorMessage = ref('')
const payload = ref<SaveItemPayload | null>(null)

async function loadCreatePayload() {
  loading.value = true
  errorMessage.value = ''
  payload.value = null

  try {
    payload.value = await fetchCustomerCreatePayload()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '客户新建页加载失败'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.open,
  open => {
    if (open) {
      void loadCreatePayload()
    }
  },
)

onMounted(() => {
  if (props.open) {
    void loadCreatePayload()
  }
})
</script>

<template>
  <FormDrawerShell
    :open="open"
    title="客户新建"
    description="侧开抽屉承载客户新建表单。"
    :loading="loading"
    :error-message="errorMessage"
    @close="emit('close')"
  >
    <DynamicFormSection
      v-if="payload"
      :head-list="payload.headList"
      :form-data="payload.data"
    />
  </FormDrawerShell>
</template>
