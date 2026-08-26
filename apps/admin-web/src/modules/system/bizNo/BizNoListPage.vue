<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  fetchBizNoBusinessTree,
  fetchBizNoRule,
  saveBizNoRule,
  type BizNoBusinessTreeItem,
  type BizNoRule,
} from './bizNoApi'

const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const businessTree = ref<BizNoBusinessTreeItem[]>([])
const selectedBusinessCode = ref('')
const rule = ref<BizNoRule | null>(null)

const selectedBusiness = computed(() =>
  businessTree.value.flatMap(item => item.children).find(item => item.businessCode === selectedBusinessCode.value),
)

const numberPreview = computed(() => {
  if (!rule.value) {
    return '—'
  }
  const datePart = rule.value.includeDate === 1 ? '-20260819' : ''
  return `${rule.value.prefix}${datePart}-${'1'.padStart(rule.value.suffixLength, '0')}`
})

onMounted(() => {
  void loadBusinessTree()
})

async function loadBusinessTree() {
  loading.value = true
  errorMessage.value = ''
  try {
    businessTree.value = await fetchBizNoBusinessTree()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '编号业务加载失败'
  } finally {
    loading.value = false
  }
}

async function selectBusiness(businessCode: string) {
  selectedBusinessCode.value = businessCode
  successMessage.value = ''
  errorMessage.value = ''
  try {
    rule.value = await fetchBizNoRule(businessCode)
  } catch (error) {
    rule.value = null
    errorMessage.value = error instanceof Error ? error.message : '编号规则加载失败'
  }
}

async function handleSave() {
  if (!rule.value) {
    return
  }
  saving.value = true
  successMessage.value = ''
  errorMessage.value = ''
  try {
    await saveBizNoRule(rule.value)
    await selectBusiness(rule.value.businessCode)
    await loadBusinessTree()
    successMessage.value = '编号规则已保存为当前公司的配置'
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '编号规则保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="biz-no-page">
    <header class="biz-no-page__header">
      <div>
        <h2>编号管理</h2>
        <p>设置业务编号的前缀、时间编码、自增后缀位数和自增方式。</p>
      </div>
    </header>

    <div v-if="loading" class="biz-no-page__state">编号业务加载中</div>
    <div v-else class="biz-no-page__layout">
      <aside class="biz-no-card biz-no-tree-panel">
        <div class="biz-no-card__heading">
          <h3>支持编号的业务</h3>
          <p>来自当前公司与默认公司的编号规则。</p>
        </div>
        <div v-if="!businessTree.length" class="biz-no-page__state">暂无可配置的编号业务</div>
        <nav v-else class="biz-no-tree" aria-label="编号业务树">
          <section v-for="group in businessTree" :key="group.businessCode" class="biz-no-tree__group">
            <h4>{{ group.businessName }}</h4>
            <button
              v-for="item in group.children"
              :key="item.businessCode"
              type="button"
              class="biz-no-tree__item"
              :class="{ 'is-active': item.businessCode === selectedBusinessCode }"
              @click="selectBusiness(item.businessCode)"
            >
              <span>{{ item.businessName }}</span>
              <small>{{ item.overridden === 1 ? '公司覆盖' : '默认规则' }}</small>
            </button>
          </section>
        </nav>
      </aside>

      <article class="biz-no-card biz-no-rule-panel">
        <div class="biz-no-card__heading">
          <div>
            <h3>当前编号规则</h3>
            <p v-if="selectedBusiness">业务编码：{{ selectedBusiness.businessCode }}</p>
          </div>
          <span v-if="rule" class="biz-no-status">{{ rule.overridden === 1 ? '公司已覆盖' : '使用默认规则' }}</span>
        </div>

        <div v-if="errorMessage" class="biz-no-message biz-no-message--error">{{ errorMessage }}</div>
        <div v-if="successMessage" class="biz-no-message biz-no-message--success">{{ successMessage }}</div>

        <form v-if="rule" class="biz-no-form" @submit.prevent="handleSave">
          <label class="biz-no-field">
            <span>编号前缀</span>
            <input v-model.trim="rule.prefix" maxlength="64" required placeholder="例如：PO" />
          </label>

          <label class="biz-no-field biz-no-field--switch">
            <span>
              <strong>包含时间编码</strong>
              <small>示例：{{ rule.includeDate === 1 ? 'PO-20260819-00001' : 'PO-00001' }}</small>
            </span>
            <input v-model="rule.includeDate" type="checkbox" :true-value="1" :false-value="0" />
          </label>

          <label class="biz-no-field">
            <span>自增后缀位数</span>
            <input v-model.number="rule.suffixLength" type="number" min="1" max="18" required />
          </label>

          <label class="biz-no-field">
            <span>自增方式</span>
            <select v-model="rule.serialMode">
              <option value="CONTINUOUS">连续递增</option>
              <option value="DAILY">按日递增</option>
            </select>
          </label>

          <div class="biz-no-preview">
            <span>编号预览</span>
            <strong>{{ numberPreview }}</strong>
          </div>

          <div class="biz-no-actions">
            <button class="brand-btn" type="submit" :disabled="saving">{{ saving ? '保存中' : '保存规则' }}</button>
          </div>
        </form>
        <div v-else class="biz-no-page__state">请选择左侧业务以查看编号规则</div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.biz-no-page {
  display: grid;
  width: min(100%, 1440px);
  box-sizing: border-box;
  gap: 24px;
  margin: 0 auto;
  padding: 12px 32px 36px;
}

.biz-no-page__header h2,
.biz-no-card__heading h3 {
  margin: 0;
}

.biz-no-page__header p,
.biz-no-card__heading p,
.biz-no-field small {
  margin: 6px 0 0;
  color: #64748b;
}

.biz-no-page__layout {
  display: grid;
  grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
  align-items: start;
  gap: 24px;
}

.biz-no-card {
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
}

.biz-no-card__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.biz-no-tree {
  display: grid;
  gap: 20px;
}

.biz-no-tree__group {
  display: grid;
  gap: 4px;
}

.biz-no-tree__group h4 {
  margin: 0;
  padding: 0 12px 4px;
  color: #334155;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.5;
}

.biz-no-tree__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 10px 12px 10px 28px;
  border: 0;
  border-radius: 8px;
  color: #334155;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.biz-no-tree__item:hover,
.biz-no-tree__item.is-active {
  color: #1d4ed8;
  background: #eff6ff;
}

.biz-no-tree__item small,
.biz-no-status {
  color: #64748b;
  font-size: 12px;
}

.biz-no-status {
  padding: 4px 8px;
  border-radius: 999px;
  background: #f1f5f9;
}

.biz-no-form {
  display: grid;
  gap: 18px;
}

.biz-no-field {
  display: grid;
  gap: 8px;
  color: #334155;
}

.biz-no-field input:not([type='checkbox']),
.biz-no-field select {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  color: #0f172a;
  background: #ffffff;
}

.biz-no-field--switch {
  grid-template-columns: 1fr auto;
  align-items: center;
}

.biz-no-field--switch span {
  display: grid;
  gap: 2px;
}

.biz-no-field--switch input {
  width: 18px;
  height: 18px;
}

.biz-no-preview {
  display: grid;
  gap: 5px;
  padding: 14px;
  border-radius: 8px;
  background: #f8fafc;
  color: #64748b;
}

.biz-no-preview strong {
  color: #0f172a;
  font-size: 18px;
}

.biz-no-actions {
  display: flex;
  justify-content: flex-end;
}

.biz-no-message,
.biz-no-page__state {
  padding: 12px;
  border-radius: 8px;
}

.biz-no-message--error {
  color: #b91c1c;
  background: #fef2f2;
}

.biz-no-message--success {
  color: #15803d;
  background: #f0fdf4;
}

.biz-no-page__state {
  color: #64748b;
  background: #f8fafc;
}

@media (max-width: 800px) {
  .biz-no-page {
    padding: 8px 16px 28px;
  }

  .biz-no-page__layout {
    grid-template-columns: 1fr;
  }

  .biz-no-card {
    padding: 20px;
  }
}
</style>
