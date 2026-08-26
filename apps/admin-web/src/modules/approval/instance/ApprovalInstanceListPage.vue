<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  approveApprovalInstance,
  fetchApprovalInstanceDetail,
  fetchApprovalInstances,
  rejectApprovalInstance,
  withdrawApprovalInstance,
  type ApprovalInstanceDetail,
  type ApprovalInstanceListItem,
  type ApprovalInstanceStatus,
  type ApprovalListView,
} from './approvalInstanceApi'

const activeView = ref<ApprovalListView>('TODO')
const detailTab = ref<'BUSINESS' | 'PROGRESS'>('BUSINESS')
const loading = ref(false)
const detailLoading = ref(false)
const actionLoading = ref(false)
const errorMessage = ref('')
const instances = ref<ApprovalInstanceListItem[]>([])
const selectedId = ref('')
const detail = ref<ApprovalInstanceDetail | null>(null)
const filters = reactive({
  businessCode: '',
  keyword: '',
})

const views: Array<{ label: string; value: ApprovalListView }> = [
  { label: '待我审批', value: 'TODO' },
  { label: '我提交的', value: 'SUBMITTED' },
  { label: '已完成', value: 'COMPLETED' },
]

const canApprove = computed(() => activeView.value === 'TODO' && detail.value?.status !== 'APPROVED'
  && detail.value?.status !== 'REJECTED' && detail.value?.status !== 'WITHDRAWN')
const canWithdraw = computed(() => activeView.value === 'SUBMITTED' && detail.value?.status !== 'APPROVED'
  && detail.value?.status !== 'REJECTED' && detail.value?.status !== 'WITHDRAWN')
const businessSnapshot = computed(() => {
  try {
    const snapshot = JSON.parse(detail.value?.subjectSnapshotJson ?? '{}') as Record<string, unknown>
    return {
      main: snapshot.main && typeof snapshot.main === 'object' ? snapshot.main as Record<string, unknown> : {},
      items: Array.isArray(snapshot.items) ? snapshot.items as Array<Record<string, unknown>> : [],
    }
  } catch {
    return { main: {}, items: [] }
  }
})

const mainFields = computed(() => Object.entries(businessSnapshot.value.main)
  .filter(([key]) => !['id', 'corpid', 'creatorId', 'modifyId', 'auditStatus'].includes(key))
  .map(([key, value]) => ({ label: fieldLabel(key), value: displayValue(value) })))
const itemColumns = computed(() => {
  const firstItem = businessSnapshot.value.items[0]
  return firstItem ? Object.keys(firstItem).filter(key => !['id', 'salesOrderId'].includes(key)) : []
})

onMounted(loadInstances)
watch(activeView, loadInstances)

async function loadInstances() {
  loading.value = true
  errorMessage.value = ''
  detail.value = null
  try {
    instances.value = await fetchApprovalInstances({
      view: activeView.value,
      businessCode: filters.businessCode || undefined,
      keyword: filters.keyword || undefined,
    })
    if (instances.value[0]) {
      await selectInstance(instances.value[0])
    } else {
      selectedId.value = ''
    }
  } catch (error) {
    instances.value = []
    errorMessage.value = error instanceof Error ? error.message : '审批列表加载失败'
  } finally {
    loading.value = false
  }
}

async function selectInstance(instance: ApprovalInstanceListItem) {
  selectedId.value = instance.instanceId
  detailLoading.value = true
  detailTab.value = 'BUSINESS'
  try {
    detail.value = await fetchApprovalInstanceDetail(instance.instanceId)
  } catch (error) {
    detail.value = null
    errorMessage.value = error instanceof Error ? error.message : '审批详情加载失败'
  } finally {
    detailLoading.value = false
  }
}

async function approve() {
  if (!detail.value) return
  actionLoading.value = true
  try {
    await approveApprovalInstance(detail.value.instanceId)
    ElMessage.success('已同意审批')
    await loadInstances()
  } catch {
    return
  } finally {
    actionLoading.value = false
  }
}

async function reject() {
  if (!detail.value) return
  try {
    const { value } = await ElMessageBox.prompt('请填写拒绝原因', '拒绝审批', {
      confirmButtonText: '确认拒绝',
      cancelButtonText: '取消',
      inputPattern: /\S+/,
      inputErrorMessage: '拒绝原因不能为空',
    })
    actionLoading.value = true
    await rejectApprovalInstance(detail.value.instanceId, value)
    ElMessage.success('已拒绝审批')
    await loadInstances()
  } catch {
    return
  } finally {
    actionLoading.value = false
  }
}

async function withdraw() {
  if (!detail.value) return
  try {
    await ElMessageBox.confirm('撤回后该单据不会进入后续业务流程，确认撤回吗？', '撤回审批', {
      confirmButtonText: '确认撤回',
      cancelButtonText: '取消',
      type: 'warning',
    })
    actionLoading.value = true
    await withdrawApprovalInstance(detail.value.instanceId)
    ElMessage.success('已撤回审批')
    await loadInstances()
  } catch {
    return
  } finally {
    actionLoading.value = false
  }
}

function resetFilters() {
  filters.businessCode = ''
  filters.keyword = ''
  void loadInstances()
}

function statusText(status: ApprovalInstanceStatus) {
  return { PENDING: '待审批', IN_PROGRESS: '审批中', APPROVED: '已通过', REJECTED: '已拒绝', WITHDRAWN: '已撤回' }[status]
}

function statusType(status: ApprovalInstanceStatus) {
  return { PENDING: 'warning', IN_PROGRESS: 'primary', APPROVED: 'success', REJECTED: 'danger', WITHDRAWN: 'info' }[status] as 'warning' | 'primary' | 'success' | 'danger' | 'info'
}

function flowStatusText(status: string) {
  return { PENDING: '待处理', PROCESSING: '进行中', APPROVED: '已完成', CANCELLED: '已终止' }[status] ?? status
}

function fieldLabel(key: string) {
  return ({ orderNo: '订单编号', orderDate: '下单日期', deliveryDate: '交货日期', customerId: '客户', warehouseId: '仓库', totalAmount: '订单金额', remark: '备注' } as Record<string, string>)[key] ?? key
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}
</script>

<template>
  <section class="approval-center-page">
    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" />
    <div class="approval-center-page__workspace">
      <aside class="approval-list-panel">
        <el-tabs v-model="activeView" stretch>
          <el-tab-pane v-for="view in views" :key="view.value" :label="view.label" :name="view.value" />
        </el-tabs>
        <div class="approval-list-panel__filters">
          <el-input v-model="filters.keyword" clearable placeholder="搜索单据摘要或申请人" @keyup.enter="loadInstances" />
          <el-input v-model="filters.businessCode" clearable placeholder="业务编码，如 SALES_ORDER" @keyup.enter="loadInstances" />
          <div class="approval-list-panel__actions">
            <el-button type="primary" :loading="loading" @click="loadInstances">查询</el-button>
            <el-button @click="resetFilters">重置</el-button>
          </div>
        </div>
        <div v-loading="loading" class="approval-list-panel__items">
          <el-empty v-if="!loading && instances.length === 0" description="暂无符合条件的审批事项" :image-size="72" />
          <button v-for="item in instances" :key="item.instanceId" type="button" class="approval-item" :class="{ 'is-active': item.instanceId === selectedId }" @click="selectInstance(item)">
            <span class="approval-item__top">
              <span>{{ item.businessName || item.businessCode }}</span>
              <el-tag size="small" :type="statusType(item.status)">{{ statusText(item.status) }}</el-tag>
            </span>
            <strong>{{ item.subjectSummary }}</strong>
            <span>申请人：{{ item.submitterName || '—' }}</span>
          </button>
        </div>
      </aside>

      <main v-loading="detailLoading" class="approval-detail-panel">
        <el-empty v-if="!detail" description="从左侧选择一条审批事项查看详情" />
        <template v-else>
          <div class="approval-detail-panel__header">
            <div>
              <span>{{ detail.businessName || detail.businessCode }}</span>
              <h2>{{ detail.subjectSummary }}</h2>
              <p>流程：{{ detail.flowName || '—' }}<template v-if="detail.flowVersion"> · V{{ detail.flowVersion }}</template></p>
            </div>
            <div class="approval-detail-panel__actions">
              <el-tag size="large" :type="statusType(detail.status)">{{ statusText(detail.status) }}</el-tag>
              <el-button v-if="canWithdraw" :loading="actionLoading" @click="withdraw">撤回</el-button>
              <template v-if="canApprove">
                <el-button :loading="actionLoading" @click="reject">拒绝</el-button>
                <el-button type="primary" :loading="actionLoading" @click="approve">同意</el-button>
              </template>
            </div>
          </div>

          <el-tabs v-model="detailTab" class="approval-detail-tabs">
            <el-tab-pane label="业务数据" name="BUSINESS">
              <section class="approval-detail-panel__section">
                <div class="section-title">单据字段</div>
                <el-descriptions :column="3" border>
                  <el-descriptions-item v-for="field in mainFields" :key="field.label" :label="field.label">{{ field.value }}</el-descriptions-item>
                </el-descriptions>
              </section>
              <section v-if="businessSnapshot.items.length" class="approval-detail-panel__section">
                <div class="section-title">单据明细</div>
                <el-table :data="businessSnapshot.items" border size="small" max-height="360">
                  <el-table-column type="index" label="行号" width="64" />
                  <el-table-column v-for="column in itemColumns" :key="column" :prop="column" :label="fieldLabel(column)" min-width="120">
                    <template #default="scope">{{ displayValue(scope.row[column]) }}</template>
                  </el-table-column>
                </el-table>
              </section>
            </el-tab-pane>
            <el-tab-pane label="审批进度" name="PROGRESS">
              <section class="approval-detail-panel__section approval-flow-progress">
                <el-steps direction="vertical" :active="detail.flowNodes?.filter(item => item.status === 'APPROVED').length ?? 0" finish-status="success">
                  <el-step v-for="node in detail.flowNodes" :key="node.nodeNo" :title="node.nodeName" :status="node.status === 'CANCELLED' ? 'error' : node.status === 'PROCESSING' ? 'process' : node.status === 'APPROVED' ? 'success' : 'wait'">
                    <template #description>
                      <p>{{ node.approverSummary || '节点无审批人，系统自动通过' }}</p>
                      <el-tag size="small" effect="plain">{{ flowStatusText(node.status) }}</el-tag>
                    </template>
                  </el-step>
                </el-steps>
              </section>
              <section v-if="detail.timeline?.length" class="approval-detail-panel__section">
                <div class="section-title">处理记录</div>
                <el-timeline>
                  <el-timeline-item v-for="(item, index) in detail.timeline" :key="`${item.operatedAt}-${index}`" :timestamp="item.operatedAt || '处理中'">
                    <strong>{{ item.nodeName }} · {{ item.action }}</strong>
                    <p>{{ item.operatorName || '系统自动处理' }}<template v-if="item.comment">：{{ item.comment }}</template></p>
                  </el-timeline-item>
                </el-timeline>
              </section>
            </el-tab-pane>
          </el-tabs>
        </template>
      </main>
    </div>
  </section>
</template>

<style scoped>
.approval-center-page { min-height: 100%; padding: 16px 24px 24px; background: var(--bg-app); }
.approval-center-page__workspace { display: grid; grid-template-columns: minmax(340px, 400px) minmax(0, 1fr); min-height: calc(100vh - 126px); overflow: hidden; border: 1px solid var(--line); border-radius: 10px; background: var(--bg-panel); box-shadow: var(--shadow-card); }
.approval-list-panel { min-width: 0; border-right: 1px solid var(--line); padding: 0 14px; }
.approval-list-panel__filters { display: grid; gap: 10px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.approval-list-panel__actions, .approval-detail-panel__actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.approval-list-panel__items { min-height: 320px; max-height: calc(100vh - 282px); overflow-y: auto; padding: 8px 0; }
.approval-item { display: grid; width: 100%; gap: 6px; padding: 13px 14px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--text-main); cursor: pointer; text-align: left; transition: background .18s ease, border-color .18s ease; }
.approval-item:hover { background: var(--bg-soft); }
.approval-item:focus-visible { outline: 2px solid var(--brand-strong); outline-offset: 2px; }
.approval-item.is-active { border-color: #fdba74; background: #fff7ed; }
.approval-item__top { display: flex; justify-content: space-between; gap: 12px; color: var(--text-sub); font-size: 12px; }
.approval-item strong, .approval-item > span:not(.approval-item__top) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.approval-item > span:not(.approval-item__top) { color: var(--text-sub); font-size: 12px; }
.approval-detail-panel { min-width: 0; padding: 20px 28px; overflow-y: auto; }
.approval-detail-panel__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.approval-detail-panel__header span { color: var(--brand-strong); font-size: 13px; }
.approval-detail-panel__header h2 { margin: 7px 0; font-size: 22px; }
.approval-detail-panel__header p, .approval-detail-panel__section p { margin: 5px 0 0; color: var(--text-sub); font-size: 13px; }
.approval-detail-tabs { margin-top: 6px; }
.approval-detail-panel__section { margin-top: 18px; }
.section-title { margin-bottom: 12px; color: var(--text-main); font-size: 15px; font-weight: 600; }
.approval-flow-progress { max-width: 680px; padding: 4px 4px 0; }
.approval-flow-progress :deep(.el-step__description) { padding-bottom: 18px; }
.approval-flow-progress :deep(.el-step__description p) { margin-bottom: 8px; }
@media (max-width: 960px) { .approval-center-page { padding: 12px; }.approval-center-page__workspace { grid-template-columns: 1fr; overflow: visible; }.approval-list-panel { border-right: 0; border-bottom: 1px solid var(--line); }.approval-list-panel__items { max-height: 360px; }.approval-detail-panel { min-height: 480px; padding: 18px; }.approval-detail-panel__header { flex-direction: column; }.approval-detail-panel__actions { width: 100%; justify-content: flex-start; }.approval-detail-panel :deep(.el-descriptions) { overflow-x: auto; } }
@media (prefers-reduced-motion: reduce) { .approval-item { transition: none; } }
</style>
