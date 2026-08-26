<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { post } from '@xbb-erp/api-sdk'

type ApprovalScene = 'CREATE' | 'UPDATE'
type ApprovalFlowStatus = 'DRAFT' | 'PUBLISHED' | 'DISABLED' | 'ARCHIVED'
type CanvasNodeType = 'START' | 'APPROVAL' | 'CONDITION' | 'COPY' | 'END'
type ConditionOperator = 'EQ' | 'GT' | 'GE' | 'LT' | 'LE' | 'BETWEEN' | 'IN' | 'CONTAINS'

type ApprovalField = { attr: string; name: string; fieldType: string; operators: ConditionOperator[] }
type ApprovalSubject = { businessCode: string; businessName: string; scenes: ApprovalScene[]; fields: ApprovalField[] }
type ConditionRule = { fieldAttr: string; operator: ConditionOperator; value: string | string[] }
type ConditionBranch = { id: string; name: string; rules: ConditionRule[] }
type ConditionConfig = { branches: ConditionBranch[] }
type FlowNode = {
  id: string
  type: CanvasNodeType
  name: string
  approvalMode?: 'ALL_SIGN' | 'ANY_SIGN'
  approverType?: 'USER' | 'ROLE' | 'SUPERIOR'
  approverValue?: string
  superiorLevel?: number
  condition?: ConditionConfig
  branchId?: string
  copyUserIds?: string
}
type ApprovalFlowNode = { nodeNo: number; nodeName: string; approvalMode?: 'ALL_SIGN' | 'ANY_SIGN'; approvers?: Array<{ approverType?: 'USER' | 'ROLE' | 'SUPERIOR'; approverValue?: string; superiorLevel?: number }> }
type ApprovalFlow = { id: number; businessCode: string; approvalScene: ApprovalScene; flowCode: string; flowName: string; version: number; priority: number; status: ApprovalFlowStatus; scopeJson?: string; nodes: ApprovalFlowNode[] }
type EmployeeOption = { id: string; userName?: string; userCode?: string }
type RoleOption = { id: number; roleName?: string; roleCode?: string }

const context = { corpid: 'demo-corp', userId: '115014265324309213' }
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const flows = ref<ApprovalFlow[]>([])
const subjects = ref<ApprovalSubject[]>([])
const activeScene = ref<ApprovalScene>('CREATE')
const subjectDialogVisible = ref(false)
const editorVisible = ref(false)
const selectedSubjectCode = ref('')
const selectedScene = ref<ApprovalScene>('CREATE')
const selectedNodeId = ref('start')
const draggingNodeId = ref('')
const activeBranchId = ref('')
const employeeOptions = ref<EmployeeOption[]>([])
const roleOptions = ref<RoleOption[]>([])
const approverPickerVisible = ref(false)
const approverPickerKeyword = ref('')
const approverPickerLoading = ref(false)
const approverPickerType = ref<'USER' | 'ROLE'>('USER')
const approverPickerTarget = ref<'APPROVER' | 'COPY'>('APPROVER')
const approverPickerSelection = ref<string[]>([])
const flowName = ref('')
const flowCode = ref('')
const businessCode = ref('')
const approvalScene = ref<ApprovalScene>('CREATE')
const priority = ref(100)
const editingFlowId = ref<number>()
const scope = ref({ memberIds: [] as string[], departmentIds: [] as string[], roleIds: [] as string[], conditions: [] as ConditionRule[] })
const nodes = ref<FlowNode[]>([])

const selectedSubject = computed(() => subjects.value.find(subject => subject.businessCode === businessCode.value))
const selectableFields = computed(() => selectedSubject.value?.fields.filter(field => !['BUSINESS', 'SERIAL_NO'].includes(field.fieldType)) ?? [])
const selectedNode = computed(() => nodes.value.find(node => node.id === selectedNodeId.value) ?? nodes.value[0])
const displayedFlows = computed(() => flows.value.filter(flow => flow.approvalScene === activeScene.value))
const selectedApproverValues = computed<string[]>({
  get: () => selectedNode.value?.approverValue?.split(',').filter(Boolean) ?? [],
  set: values => {
    if (selectedNode.value) selectedNode.value.approverValue = values.join(',')
  },
})
const selectedCopyUserValues = computed<string[]>({
  get: () => selectedNode.value?.copyUserIds?.split(',').filter(Boolean) ?? [],
  set: values => {
    if (selectedNode.value) selectedNode.value.copyUserIds = values.join(',')
  },
})
const mainFlowNodes = computed(() => nodes.value.filter(node => !node.branchId))
const editorTitle = computed(() => editingFlowId.value ? '编辑审批流程' : '新建审批流程')

onMounted(() => void loadPage())

async function loadPage() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [loadedFlows, loadedSubjects, employees, roles] = await Promise.all([
      post<ApprovalFlow[]>('/erp/v1/approval/flow/list', context),
      post<ApprovalSubject[]>('/erp/v1/approval/flow/catalog', context),
      post<{ list: EmployeeOption[] }>('/erp/v1/org/employee/list', { ...context, pageNum: 1, pageSize: 200 }),
      post<{ list: RoleOption[] }>('/erp/v1/org/role/list', { ...context, pageNum: 1, pageSize: 200, roleStatus: 1 }),
    ])
    flows.value = loadedFlows
    subjects.value = loadedSubjects
    employeeOptions.value = employees.list ?? []
    roleOptions.value = roles.list ?? []
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '审批流程配置加载失败'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingFlowId.value = undefined
  selectedSubjectCode.value = subjects.value[0]?.businessCode ?? ''
  selectedScene.value = activeScene.value
  subjectDialogVisible.value = true
}

function confirmSubject() {
  const subject = subjects.value.find(item => item.businessCode === selectedSubjectCode.value)
  if (!subject || !subject.scenes.includes(selectedScene.value)) {
    errorMessage.value = '请选择可用的业务对象和审批场景'
    return
  }
  businessCode.value = subject.businessCode
  approvalScene.value = selectedScene.value
  flowName.value = `${subject.businessName}${approvalScene.value === 'CREATE' ? '新建审批' : '编辑审批'}`
  flowCode.value = `${subject.businessCode}_${approvalScene.value}_DEFAULT`
  priority.value = 100
  editingFlowId.value = undefined
  scope.value = { memberIds: [], departmentIds: [], roleIds: [], conditions: [] }
  nodes.value = [{ id: 'start', type: 'START', name: '开始' }, { id: 'end', type: 'END', name: '结束' }]
  selectedNodeId.value = 'start'
  subjectDialogVisible.value = false
  editorVisible.value = true
}

function updateFlowInList(flow: ApprovalFlow) {
  const index = flows.value.findIndex(item => item.id === flow.id)
  if (index >= 0) flows.value.splice(index, 1, flow)
  else flows.value.unshift(flow)
}

function restoreCanvasNodes(flow: ApprovalFlow) {
  const scopeData = flow.scopeJson ? JSON.parse(flow.scopeJson) as { applicability?: typeof scope.value; canvasNodes?: FlowNode[] } : {}
  scope.value = scopeData.applicability ?? { memberIds: [], departmentIds: [], roleIds: [], conditions: [] }
  const canvasNodes = scopeData.canvasNodes?.length ? scopeData.canvasNodes : flow.nodes.map((node, index) => ({
    id: crypto.randomUUID(),
    type: 'APPROVAL' as const,
    name: node.nodeName,
    approvalMode: node.approvalMode ?? 'ANY_SIGN',
    approverType: node.approvers?.[0]?.approverType ?? 'USER',
    approverValue: node.approvers?.[0]?.approverValue,
    superiorLevel: node.approvers?.[0]?.superiorLevel ?? 1,
    nodeNo: index + 1,
  }))
  nodes.value = [{ id: 'start', type: 'START', name: '开始' }, ...canvasNodes, { id: 'end', type: 'END', name: '结束' }]
  activeBranchId.value = ''
  selectedNodeId.value = 'start'
}

async function openEdit(flow: ApprovalFlow) {
  saving.value = true
  errorMessage.value = ''
  try {
    const editable = await post<ApprovalFlow>('/erp/v1/approval/flow/detail', { ...context, id: flow.id })
    editingFlowId.value = editable.id
    businessCode.value = editable.businessCode
    approvalScene.value = editable.approvalScene
    flowName.value = editable.flowName
    flowCode.value = editable.flowCode
    priority.value = editable.priority
    restoreCanvasNodes(editable)
    editorVisible.value = true
    successMessage.value = ''
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '打开流程编辑失败'
  } finally {
    saving.value = false
  }
}

function createConditionBranch(name: string, field?: ApprovalField): ConditionBranch {
  return { id: crypto.randomUUID(), name, rules: field ? [{ fieldAttr: field.attr, operator: field.operators[0], value: '' }] : [] }
}

function appendNode(type: Exclude<CanvasNodeType, 'START' | 'END'>) {
  const labels = { APPROVAL: '审批节点', CONDITION: '条件节点', COPY: '抄送节点' }
  const conditionNode = nodes.value.find(node => node.type === 'CONDITION')
  const branchId = type !== 'CONDITION' && conditionNode?.condition?.branches.some(branch => branch.id === activeBranchId.value) ? activeBranchId.value : undefined
  const node: FlowNode = {
    id: crypto.randomUUID(),
    type,
    name: labels[type],
    approvalMode: type === 'APPROVAL' ? 'ANY_SIGN' : undefined,
    approverType: type === 'APPROVAL' ? 'USER' : undefined,
    condition: type === 'CONDITION' ? { branches: [createConditionBranch('如果'), createConditionBranch('否则')] } : undefined,
    branchId,
    copyUserIds: type === 'COPY' ? '' : undefined,
  }
  nodes.value.splice(nodes.value.length - 1, 0, node)
  if (type === 'CONDITION') activeBranchId.value = node.condition?.branches[0]?.id ?? ''
  selectedNodeId.value = node.id
}
function removeSelectedNode() {
  if (!selectedNode.value || ['START', 'END'].includes(selectedNode.value.type)) return
  nodes.value = nodes.value.filter(node => node.id !== selectedNode.value?.id)
  selectedNodeId.value = 'start'
}

function isRoleOption(option: EmployeeOption | RoleOption): option is RoleOption {
  return 'roleName' in option || 'roleCode' in option
}

function approverOptionLabel(option: EmployeeOption | RoleOption) {
  if (isRoleOption(option)) return option.roleName || option.roleCode || option.id
  return option.userName || option.userCode || option.id
}
function approverOptions() {
  return selectedNode.value?.approverType === 'ROLE' ? roleOptions.value : employeeOptions.value
}
function openApproverPicker() {
  if (!selectedNode.value || !['USER', 'ROLE'].includes(selectedNode.value.approverType ?? '')) return
  approverPickerTarget.value = 'APPROVER'
  approverPickerType.value = selectedNode.value.approverType as 'USER' | 'ROLE'
  approverPickerKeyword.value = ''
  approverPickerSelection.value = [...selectedApproverValues.value]
  approverPickerVisible.value = true
}
function openCopyUserPicker() {
  if (!selectedNode.value || selectedNode.value.type !== 'COPY') return
  approverPickerTarget.value = 'COPY'
  approverPickerType.value = 'USER'
  approverPickerKeyword.value = ''
  approverPickerSelection.value = [...selectedCopyUserValues.value]
  approverPickerVisible.value = true
}
async function searchApproverOptions() {
  approverPickerLoading.value = true
  try {
    if (approverPickerType.value === 'ROLE') {
      const result = await post<{ list: RoleOption[] }>('/erp/v1/org/role/list', { ...context, pageNum: 1, pageSize: 200, keyword: approverPickerKeyword.value, roleStatus: 1 })
      roleOptions.value = result.list ?? []
    } else {
      const result = await post<{ list: EmployeeOption[] }>('/erp/v1/org/employee/list', { ...context, pageNum: 1, pageSize: 200, keyword: approverPickerKeyword.value })
      employeeOptions.value = result.list ?? []
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '审批人选项加载失败'
  } finally {
    approverPickerLoading.value = false
  }
}
function confirmApproverPicker() {
  if (approverPickerTarget.value === 'COPY') selectedCopyUserValues.value = approverPickerSelection.value
  else selectedApproverValues.value = approverPickerSelection.value
  approverPickerVisible.value = false
}
function isApproverConfigured(node: FlowNode) {
  if (node.type !== 'APPROVAL') return true
  if (node.approverType === 'SUPERIOR') return (node.superiorLevel ?? 0) > 0
  return Boolean(node.approverValue?.split(',').filter(Boolean).length)
}
function isConditionConfigured(node: FlowNode) {
  return node.type !== 'CONDITION' || Boolean(node.condition?.branches.slice(0, -1).every(branch => branch.rules.length > 0 && branch.rules.every(isConditionRuleConfigured)))
}
function isConditionRuleConfigured(rule: ConditionRule) {
  if (!rule.fieldAttr) return false
  if (Array.isArray(rule.value)) return rule.value.length === 2 && rule.value.every(value => Boolean(value?.trim()))
  return Boolean(rule.value.trim())
}
function isCopyConfigured(node: FlowNode) {
  return node.type !== 'COPY' || Boolean(node.copyUserIds?.split(',').filter(Boolean).length)
}
function isNodeConfigured(node: FlowNode) {
  return isApproverConfigured(node) && isConditionConfigured(node) && isCopyConfigured(node)
}

function fieldOf(rule: ConditionRule) { return selectableFields.value.find(field => field.attr === rule.fieldAttr) }
function conditionFieldOptions(branch: ConditionBranch, currentRule: ConditionRule) {
  const usedFields = new Set(branch.rules.filter(rule => rule !== currentRule).map(rule => rule.fieldAttr))
  return selectableFields.value.filter(field => !usedFields.has(field.attr) || field.attr === currentRule.fieldAttr)
}
function isConditionFieldDisabled(branch: ConditionBranch | undefined, currentRule: ConditionRule, fieldAttr: string) {
  return Boolean(branch?.rules.some(rule => rule !== currentRule && rule.fieldAttr === fieldAttr))
}
function isBetween(rule: ConditionRule) { return rule.operator === 'BETWEEN' }
function isDateRule(rule: ConditionRule) { return fieldOf(rule)?.fieldType === 'DATE' }
function ruleValue(rule: ConditionRule, index = 0) { return Array.isArray(rule.value) ? rule.value[index] ?? '' : rule.value }
function setRuleValue(rule: ConditionRule, value: string | string[], index = 0) {
  if (isBetween(rule)) {
    if (Array.isArray(value)) {
      rule.value = value
      return
    }
    const range = Array.isArray(rule.value) ? [...rule.value] : ['', '']
    range[index] = value
    rule.value = range
    return
  }
  rule.value = typeof value === 'string' ? value : value[0] ?? ''
}
function changeRuleField(rule: ConditionRule, branch?: ConditionBranch) {
  branch = branch ?? selectedNode.value?.condition?.branches.find(item => item.rules.includes(rule))
  if (branch && branch.rules.filter(item => item !== rule).some(item => item.fieldAttr === rule.fieldAttr)) {
    const availableField = conditionFieldOptions(branch, rule).find(field => !branch.rules.some(item => item !== rule && item.fieldAttr === field.attr))
    rule.fieldAttr = availableField?.attr ?? ''
    rule.operator = availableField?.operators[0] ?? 'EQ'
    rule.value = ''
    errorMessage.value = '同一条件分支内不能重复选择字段'
    return
  }
  const field = fieldOf(rule)
  rule.operator = field?.operators[0] ?? 'EQ'
  rule.value = ''
}
function changeRuleOperator(rule: ConditionRule) { rule.value = isBetween(rule) ? ['', ''] : '' }
function addConditionRule(branch: ConditionBranch) {
  branch.rules.push({ fieldAttr: '', operator: 'EQ', value: '' })
}
function removeConditionRule(branch: ConditionBranch, ruleIndex: number) { branch.rules.splice(ruleIndex, 1) }
function addConditionBranch(node: FlowNode) {
  if (!node.condition) return
  const elseIndex = node.condition.branches.length - 1
  const branch = createConditionBranch(`否则如果 ${elseIndex}`)
  node.condition.branches.splice(elseIndex, 0, branch)
  activeBranchId.value = branch.id
}
function removeConditionBranch(node: FlowNode, branchIndex: number) {
  if (!node.condition || branchIndex === node.condition.branches.length - 1 || node.condition.branches.length <= 2) return
  node.condition.branches.splice(branchIndex, 1)
  activeBranchId.value = node.condition.branches[Math.max(0, branchIndex - 1)]?.id ?? ''
}
function branchName(branchId?: string) {
  const condition = nodes.value.find(node => node.type === 'CONDITION')
  return condition?.condition?.branches.find(branch => branch.id === branchId)?.name
}
function conditionBranchStyle(branches: ConditionBranch[]) {
  const branchCount = branches.length
  const trackWidth = 220
  const trackGap = 28
  const longestBranchLength = Math.max(0, ...branches.map(branch => branchNodes(branch.id).length))
  return {
    '--branch-count': String(branchCount),
    '--branch-line-inset': `${trackWidth / 2}px`,
    '--branch-track-height': `${90 + longestBranchLength * 114 + 56}px`,
    width: `${branchCount * trackWidth + Math.max(0, branchCount - 1) * trackGap}px`,
  }
}
function selectBranch(branch: ConditionBranch) { activeBranchId.value = branch.id }
function branchNodes(branchId: string) { return nodes.value.filter(node => node.branchId === branchId) }
function addScopeCondition() {
  const field = selectableFields.value[0]
  if (field) scope.value.conditions.push({ fieldAttr: field.attr, operator: field.operators[0], value: '' })
}
function removeScopeCondition(ruleIndex: number) { scope.value.conditions.splice(ruleIndex, 1) }

function canDragNode(node: FlowNode) { return node.type === 'APPROVAL' || node.type === 'COPY' }
function startDragging(node: FlowNode) { if (canDragNode(node)) draggingNodeId.value = node.id }
function stopDragging() { draggingNodeId.value = '' }
function dropNodeAt(index: number) {
  const sourceIndex = nodes.value.findIndex(node => node.id === draggingNodeId.value)
  if (sourceIndex < 0 || sourceIndex === index || sourceIndex + 1 === index) {
    stopDragging()
    return
  }
  const targetMainNode = mainFlowNodes.value[index]
  const previousMainNode = mainFlowNodes.value[index - 1]
  const [node] = nodes.value.splice(sourceIndex, 1)
  if (previousMainNode?.type === 'CONDITION') {
    node.branchId = undefined
    const conditionIndex = nodes.value.findIndex(item => item.id === previousMainNode.id)
    nodes.value.splice(conditionIndex + 1, 0, node)
    activeBranchId.value = ''
    selectedNodeId.value = node.id
    stopDragging()
    return
  }
  if (targetMainNode) node.branchId = undefined
  nodes.value.splice(sourceIndex < index ? index - 1 : index, 0, node)
  selectedNodeId.value = node.id
  stopDragging()
}
function dropNodeToBranch(branchId: string, beforeNodeId?: string) {
  const sourceIndex = nodes.value.findIndex(node => node.id === draggingNodeId.value)
  if (sourceIndex < 0 || !canDragNode(nodes.value[sourceIndex])) {
    stopDragging()
    return
  }
  const [node] = nodes.value.splice(sourceIndex, 1)
  node.branchId = branchId
  const beforeIndex = beforeNodeId ? nodes.value.findIndex(item => item.id === beforeNodeId) : -1
  if (beforeIndex >= 0) {
    nodes.value.splice(beforeIndex, 0, node)
  } else {
    const branchIndexes = nodes.value.map((item, index) => item.branchId === branchId ? index : -1).filter(index => index >= 0)
    nodes.value.splice(branchIndexes.length ? branchIndexes[branchIndexes.length - 1] + 1 : nodes.value.length - 1, 0, node)
  }
  activeBranchId.value = branchId
  selectedNodeId.value = node.id
  stopDragging()
}
function dropNodeAfterCondition(conditionNodeId: string) {
  const sourceIndex = nodes.value.findIndex(node => node.id === draggingNodeId.value)
  if (sourceIndex < 0 || !canDragNode(nodes.value[sourceIndex])) {
    stopDragging()
    return
  }
  const [node] = nodes.value.splice(sourceIndex, 1)
  node.branchId = undefined
  const conditionIndex = nodes.value.findIndex(item => item.id === conditionNodeId)
  nodes.value.splice(conditionIndex + 1, 0, node)
  activeBranchId.value = ''
  selectedNodeId.value = node.id
  stopDragging()
}

async function chooseAnotherSubject() {
  if (nodes.value.some(node => node.type === 'CONDITION')) await ElMessageBox.confirm('更换业务会清空条件分支，是否继续？', '更换业务', { type: 'warning' })
  selectedSubjectCode.value = businessCode.value
  selectedScene.value = approvalScene.value
  editorVisible.value = false
  subjectDialogVisible.value = true
}

async function saveFlow() {
  const approvalNodes = nodes.value.filter(node => node.type === 'APPROVAL')
  if (!flowName.value.trim() || !businessCode.value || approvalNodes.length === 0) {
    errorMessage.value = '请填写流程名称，并至少添加一个审批节点'
    return
  }
  const incompleteNode = nodes.value.find(node => !isNodeConfigured(node))
  if (incompleteNode) {
    selectedNodeId.value = incompleteNode.id
    errorMessage.value = incompleteNode.type === 'CONDITION'
      ? '请为条件分支配置条件字段和匹配值'
      : incompleteNode.type === 'COPY' ? '请为抄送节点配置抄送人员' : '请为审批节点配置审批人员或角色'
    ElMessage.warning(errorMessage.value)
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    const creating = !editingFlowId.value
    const saved = await post<ApprovalFlow>('/erp/v1/approval/flow/saveDraft', {
      ...context,
      id: editingFlowId.value,
      businessCode: businessCode.value,
      approvalScene: approvalScene.value,
      flowCode: flowCode.value,
      flowName: flowName.value,
      priority: priority.value,
      scopeJson: JSON.stringify({ applicability: scope.value, canvasNodes: nodes.value.filter(node => !['START', 'END'].includes(node.type)) }),
      nodes: approvalNodes.map((node, index) => ({ nodeNo: index + 1, nodeName: node.name, approvalMode: node.approvalMode, approvers: [{ approverType: node.approverType, approverValue: node.approverValue, superiorLevel: node.superiorLevel }] })),
    })
    updateFlowInList(saved)
    editingFlowId.value = saved.id
    editorVisible.value = false
    successMessage.value = creating
      ? '流程已保存为未启用状态；主动启用后才会参与审批匹配'
      : '流程已保存'
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '流程保存失败'
  } finally {
    saving.value = false
  }
}

async function toggleFlowStatus(flow: ApprovalFlow) {
  saving.value = true
  errorMessage.value = ''
  try {
    const published = flow.status !== 'PUBLISHED'
    const updated = await post<ApprovalFlow>(published ? '/erp/v1/approval/flow/publish' : '/erp/v1/approval/flow/disable', { ...context, id: flow.id })
    updateFlowInList(updated)
    successMessage.value = published ? '流程已启用' : '流程已停用'
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '流程状态更新失败'
  } finally {
    saving.value = false
  }
}

async function removeFlow(flow: ApprovalFlow) {
  try {
    await ElMessageBox.confirm(
      `确认删除审批流程“${flow.flowName}”吗？删除后无法恢复，但不影响历史审批单据查看流程。`,
      '删除审批流程',
      {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }

  saving.value = true
  errorMessage.value = ''
  try {
    await post('/erp/v1/approval/flow/delete', { ...context, id: flow.id })
    flows.value = flows.value.filter(item => item.id !== flow.id)
    successMessage.value = '流程已删除'
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '流程删除失败'
  } finally {
    saving.value = false
  }
}

function statusLabel(status: ApprovalFlowStatus) { return { DRAFT: '未启用', PUBLISHED: '已启用', DISABLED: '已停用', ARCHIVED: '已归档' }[status] }
function nodeLabel(type: CanvasNodeType) { return { START: '开始', APPROVAL: '审批', CONDITION: '条件节点', COPY: '抄送', END: '结束' }[type] }
function branchSummary(branch: ConditionBranch) {
  if (!branch.rules.length) return branch.name === '否则' ? '其他情况' : '请设置触发条件'
  return branch.rules.map(rule => `${fieldOf(rule)?.name ?? rule.fieldAttr} ${operatorLabel(rule.operator)}`).join('、')
}
function operatorLabel(operator: ConditionOperator) {
  return { EQ: '等于', GT: '大于', GE: '大于等于', LT: '小于', LE: '小于等于', BETWEEN: '介于', IN: '属于', CONTAINS: '包含' }[operator]
}
function needsNormalConnector(index: number) {
  return index > 0 && nodes.value[index - 1]?.type !== 'CONDITION'
}
</script>

<template>
  <section class="approval-flow-page">
    <header class="approval-flow-page__header">
      <div><h2>审批设置</h2><p>先选择业务对象，条件分支只使用该业务允许审批的字段。</p></div>
      <el-button type="primary" @click="openCreate">新建流程</el-button>
    </header>
    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" class="message" />
    <el-alert v-if="successMessage" :title="successMessage" type="success" show-icon :closable="false" class="message" />
    <el-tabs v-model="activeScene"><el-tab-pane label="新建审批" name="CREATE" /><el-tab-pane label="编辑审批" name="UPDATE" /></el-tabs>
    <div v-if="loading" class="state-panel">审批流程加载中…</div>
    <div v-else-if="!displayedFlows.length" class="state-panel">暂未配置审批流程。</div>
    <div v-else class="flow-list">
      <article v-for="flow in displayedFlows" :key="flow.id" class="flow-card">
        <div>
          <h3>{{ flow.flowName }}</h3>
          <p>{{ flow.businessCode }} · V{{ flow.version }} · 优先级 {{ flow.priority }}</p>
        </div>
        <el-tag :type="flow.status === 'PUBLISHED' ? 'success' : 'info'">
          {{ statusLabel(flow.status) }}
        </el-tag>
        <p class="flow-card__node-summary">{{ flow.nodes.map(node => node.nodeName).join(' → ') }}</p>
        <div class="flow-card__actions">
          <el-button @click="openEdit(flow)">编辑</el-button>
          <el-button
            :type="flow.status === 'PUBLISHED' ? 'danger' : 'primary'"
            :loading="saving"
            @click="toggleFlowStatus(flow)"
          >
            {{ flow.status === 'PUBLISHED' ? '停用' : '启用' }}
          </el-button>
          <el-button
            v-if="flow.status === 'DRAFT' || flow.status === 'DISABLED'"
            type="danger"
            plain
            :loading="saving"
            @click="removeFlow(flow)"
          >
            删除
          </el-button>
        </div>
      </article>
    </div>

    <el-dialog v-model="subjectDialogVisible" title="选择审批业务" width="520px" :close-on-click-modal="false"><el-form label-position="top"><el-form-item label="业务对象"><el-select v-model="selectedSubjectCode" class="full-width"><el-option v-for="subject in subjects" :key="subject.businessCode" :value="subject.businessCode" :label="subject.businessName" /></el-select></el-form-item><el-form-item label="审批场景"><el-radio-group v-model="selectedScene"><el-radio :disabled="!subjects.find(item => item.businessCode === selectedSubjectCode)?.scenes.includes('CREATE')" value="CREATE">新建审批</el-radio><el-radio :disabled="!subjects.find(item => item.businessCode === selectedSubjectCode)?.scenes.includes('UPDATE')" value="UPDATE">编辑审批</el-radio></el-radio-group></el-form-item></el-form><template #footer><el-button @click="subjectDialogVisible = false">取消</el-button><el-button type="primary" @click="confirmSubject">进入流程设计</el-button></template></el-dialog>

    <el-dialog v-model="approverPickerVisible" :title="approverPickerType === 'ROLE' ? '选择审批角色' : '选择审批人员'" width="620px" append-to-body><div class="approver-picker"><el-input v-model="approverPickerKeyword" clearable placeholder="搜索名称或编码" @keyup.enter="searchApproverOptions"><template #append><el-button :loading="approverPickerLoading" @click="searchApproverOptions">搜索</el-button></template></el-input><div class="approver-picker__summary">已选择 {{ approverPickerSelection.length }} 项</div><el-checkbox-group v-model="approverPickerSelection" class="approver-option-list"><template v-if="approverPickerType === 'ROLE'"><el-checkbox v-for="option in roleOptions" :key="option.id" :value="String(option.id)">{{ approverOptionLabel(option) }}</el-checkbox></template><template v-else><el-checkbox v-for="option in employeeOptions" :key="option.id" :value="option.id">{{ approverOptionLabel(option) }}</el-checkbox></template></el-checkbox-group></div><template #footer><el-button @click="approverPickerVisible = false">取消</el-button><el-button type="primary" @click="confirmApproverPicker">确定</el-button></template></el-dialog>

    <el-dialog v-model="editorVisible" :title="editorTitle" fullscreen destroy-on-close class="approval-flow-editor-dialog">
      <div class="editor-header"><el-input v-model="flowName" aria-label="流程名称" placeholder="流程名称" /><div class="editor-header__actions"><el-button type="primary" :loading="saving" @click="saveFlow">保存</el-button></div></div>
      <div class="editor-layout"><main class="canvas-panel"><div class="node-tools"><el-button @click="appendNode('APPROVAL')">添加审批节点</el-button><el-button @click="appendNode('CONDITION')">添加条件节点</el-button><el-button @click="appendNode('COPY')">添加抄送节点</el-button><span class="branch-hint">新增节点归属：{{ activeBranchId ? branchName(activeBranchId) : '主流程' }}</span><el-button v-if="activeBranchId" text @click="activeBranchId = ''">切换到主流程</el-button></div><p class="canvas-tip">将审批或抄送节点直接拖到某个条件分支的“放入此分支”区域，即可改变节点归属。</p><div class="flow-canvas" aria-label="审批流程图"><template v-for="(node, index) in mainFlowNodes" :key="node.id"><div v-if="index > 0 && mainFlowNodes[index - 1]?.type !== 'CONDITION'" class="flow-connector-wrap"><div class="flow-connector"></div><div class="drop-slot" :class="{ active: draggingNodeId }" @dragover.prevent @drop="dropNodeAt(index)">拖到这里</div></div><button type="button" class="canvas-node" :class="[`canvas-node--${node.type.toLowerCase()}`, { active: node.id === selectedNodeId, draggable: canDragNode(node), incomplete: !isNodeConfigured(node) }]" :draggable="canDragNode(node)" @dragstart="startDragging(node)" @dragend="stopDragging" @click="selectedNodeId = node.id"><small><span>{{ nodeLabel(node.type) }}</span><i v-if="!isNodeConfigured(node)" class="node-warning" title="节点配置未完成">!</i></small><strong>{{ node.name }}</strong><em v-if="canDragNode(node)">主流程 · 可拖动</em></button><template v-if="node.type === 'CONDITION' && node.condition"><div class="condition-branches" :style="conditionBranchStyle(node.condition.branches)"><div v-for="branch in node.condition.branches" :key="branch.id" class="condition-branch-track" :class="{ 'has-node': branchNodes(branch.id).length > 0 }"><article class="condition-branch-card" :class="{ selected: branch.id === activeBranchId }" @click="selectBranch(branch)"><strong>{{ branch.name }}</strong><span>{{ branchSummary(branch) }}</span><em>{{ branch.id === activeBranchId ? '当前新增节点将进入此分支' : '点击选择分支' }}</em></article><div class="branch-drop-slot" :class="{ active: draggingNodeId, 'has-node': branchNodes(branch.id).length }" @dragover.prevent @drop="dropNodeToBranch(branch.id)">放入此分支</div><template v-for="(branchNode, branchNodeIndex) in branchNodes(branch.id)" :key="branchNode.id"><div class="branch-node-connector"></div><div class="branch-node-drop-slot" :class="{ active: draggingNodeId }" @dragover.prevent @drop="dropNodeToBranch(branch.id, branchNode.id)">拖到这里</div><button type="button" class="canvas-node canvas-node--branch" :class="[`canvas-node--${branchNode.type.toLowerCase()}`, { active: branchNode.id === selectedNodeId, draggable: canDragNode(branchNode), incomplete: !isNodeConfigured(branchNode) }]" :draggable="canDragNode(branchNode)" @dragstart="startDragging(branchNode)" @dragend="stopDragging" @click="selectedNodeId = branchNode.id"><small><span>{{ nodeLabel(branchNode.type) }}</span><i v-if="!isNodeConfigured(branchNode)" class="node-warning" title="节点配置未完成">!</i></small><strong>{{ branchNode.name }}</strong><em>可拖动</em></button><div v-if="branchNodeIndex === branchNodes(branch.id).length - 1" class="branch-node-drop-slot branch-node-drop-slot--end" :class="{ active: draggingNodeId }" @dragover.prevent @drop="dropNodeToBranch(branch.id)">拖到这里</div></template><div class="branch-tail-connector"></div></div></div><div class="flow-connector flow-connector--merge" :style="conditionBranchStyle(node.condition.branches)"><div class="drop-slot" :class="{ active: draggingNodeId }" @dragover.prevent @drop="dropNodeAt(index + 1)">拖到这里</div></div></template></template></div></main>
        <aside class="settings-panel"><template v-if="selectedNode?.type === 'START' || selectedNode?.type === 'END'"><div class="settings-panel__title"><h3>全局设置</h3><el-button text @click="chooseAnotherSubject">重新选择业务</el-button></div><el-form label-position="top"><el-form-item label="业务对象"><el-input :model-value="selectedSubject?.businessName" disabled /></el-form-item><el-form-item label="审批场景"><el-input :model-value="approvalScene === 'CREATE' ? '新建审批' : '编辑审批'" disabled /></el-form-item><el-form-item label="流程编码"><el-input v-model="flowCode" /></el-form-item><el-form-item label="优先级"><el-input-number v-model="priority" :min="1" /></el-form-item><el-form-item label="适用成员"><el-select v-model="scope.memberIds" multiple filterable allow-create placeholder="输入成员 ID" class="full-width" /></el-form-item><el-form-item label="适用部门"><el-select v-model="scope.departmentIds" multiple filterable allow-create placeholder="输入部门 ID" class="full-width" /></el-form-item><el-form-item label="适用角色"><el-select v-model="scope.roleIds" multiple filterable allow-create placeholder="输入角色 ID" class="full-width" /></el-form-item><el-form-item label="适用数据条件"><div v-for="(rule, index) in scope.conditions" :key="index" class="condition-rule"><el-select v-model="rule.fieldAttr" class="condition-field" @change="changeRuleField(rule)"><el-option v-for="field in selectableFields" :key="field.attr" :value="field.attr" :label="field.name" /></el-select><el-select v-model="rule.operator" class="condition-operator" @change="changeRuleOperator(rule)"><el-option v-for="operator in fieldOf(rule)?.operators" :key="operator" :value="operator" :label="operator" /></el-select><el-date-picker v-if="isDateRule(rule) && !isBetween(rule)" :model-value="ruleValue(rule)" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" @update:model-value="setRuleValue(rule, String($event ?? ''))" /><el-date-picker v-else-if="isDateRule(rule)" :model-value="Array.isArray(rule.value) ? rule.value : []" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" @update:model-value="setRuleValue(rule, ($event ?? []) as string[])" /><el-input v-else-if="!isBetween(rule)" :model-value="ruleValue(rule)" placeholder="条件值" @update:model-value="setRuleValue(rule, String($event))" /><template v-else><el-input :model-value="ruleValue(rule, 0)" placeholder="起始值" @update:model-value="setRuleValue(rule, String($event), 0)" /><el-input :model-value="ruleValue(rule, 1)" placeholder="结束值" @update:model-value="setRuleValue(rule, String($event), 1)" /></template><el-button text type="danger" @click="removeScopeCondition(index)">删除</el-button></div><el-button text type="primary" @click="addScopeCondition">添加数据条件</el-button></el-form-item></el-form></template>
          <template v-else-if="selectedNode"><div class="settings-panel__title"><h3>{{ nodeLabel(selectedNode.type) }}设置</h3><el-button text type="danger" @click="removeSelectedNode">删除</el-button></div><el-form label-position="top"><el-form-item label="节点名称"><el-input v-model="selectedNode.name" /></el-form-item><template v-if="selectedNode.type === 'APPROVAL'"><el-form-item label="审批方式"><el-radio-group v-model="selectedNode.approvalMode"><el-radio value="ANY_SIGN">或签</el-radio><el-radio value="ALL_SIGN">会签</el-radio></el-radio-group></el-form-item><el-form-item label="审批人类型"><el-select v-model="selectedNode.approverType" class="full-width"><el-option value="SUPERIOR" label="上级主管" /><el-option value="USER" label="指定人员" /><el-option value="ROLE" label="指定角色" /></el-select></el-form-item><el-form-item v-if="selectedNode.approverType === 'SUPERIOR'" label="主管层级"><el-input-number v-model="selectedNode.superiorLevel" :min="1" :max="9" /></el-form-item><el-form-item v-else :label="selectedNode.approverType === 'USER' ? '审批人员' : '审批角色'"><div class="approver-select-line"><el-select v-model="selectedApproverValues" multiple filterable collapse-tags placeholder="快捷选择" class="full-width"><el-option v-for="option in approverOptions()" :key="String(option.id)" :value="String(option.id)" :label="approverOptionLabel(option)" /></el-select><el-button @click="openApproverPicker">独立选择</el-button></div></el-form-item></template>
            <template v-if="selectedNode.type === 'CONDITION'"><div class="condition-header"><span>分支配置</span><el-button text type="primary" @click="addConditionBranch(selectedNode)">增加分支</el-button></div><div v-for="(branch, branchIndex) in selectedNode.condition!.branches" :key="branchIndex" class="condition-branch"><div class="condition-branch__header"><strong>{{ branch.name }}</strong><el-button v-if="branchIndex < selectedNode.condition!.branches.length - 1 && selectedNode.condition!.branches.length > 2" text type="danger" @click="removeConditionBranch(selectedNode, branchIndex)">删除分支</el-button></div><template v-if="branchIndex < selectedNode.condition!.branches.length - 1"><div v-for="(rule, ruleIndex) in branch.rules" :key="ruleIndex" class="condition-rule" :class="{ incomplete: !isConditionRuleConfigured(rule) }"><el-select v-model="rule.fieldAttr" class="condition-field" placeholder="请选择字段" @change="changeRuleField(rule)"><el-option v-for="field in selectableFields" :key="field.attr" :value="field.attr" :label="field.name" :disabled="isConditionFieldDisabled(branch, rule, field.attr)" /></el-select><el-select v-model="rule.operator" class="condition-operator" @change="changeRuleOperator(rule)"><el-option v-for="operator in fieldOf(rule)?.operators" :key="operator" :value="operator" :label="operatorLabel(operator)" /></el-select><el-date-picker v-if="isDateRule(rule) && !isBetween(rule)" :model-value="ruleValue(rule)" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" @update:model-value="setRuleValue(rule, String($event ?? ''))" /><el-date-picker v-else-if="isDateRule(rule)" :model-value="Array.isArray(rule.value) ? rule.value : []" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" @update:model-value="setRuleValue(rule, ($event ?? []) as string[])" /><el-input v-else-if="!isBetween(rule)" :model-value="ruleValue(rule)" placeholder="条件值" @update:model-value="setRuleValue(rule, String($event))" /><template v-else><el-input :model-value="ruleValue(rule, 0)" placeholder="起始值" @update:model-value="setRuleValue(rule, String($event), 0)" /><el-input :model-value="ruleValue(rule, 1)" placeholder="结束值" @update:model-value="setRuleValue(rule, String($event), 1)" /></template><el-button text type="danger" @click="removeConditionRule(branch, ruleIndex)">删除</el-button></div><el-button text type="primary" @click="addConditionRule(branch)">添加条件</el-button></template><p v-else class="else-tip">当前条件均不满足时，进入此分支。</p></div></template><el-form-item v-if="selectedNode.type === 'COPY'" label="抄送人员"><div class="approver-select-line"><el-select v-model="selectedCopyUserValues" multiple filterable collapse-tags placeholder="快捷选择" class="full-width"><el-option v-for="option in employeeOptions" :key="option.id" :value="option.id" :label="approverOptionLabel(option)" /></el-select><el-button @click="openCopyUserPicker">独立选择</el-button></div></el-form-item></el-form></template></aside>
      </div>
    </el-dialog>
  </section>
</template>

<style scoped>
.approval-flow-page { min-height: 100%; padding: 24px; color: #0f172a; }.approval-flow-page__header, .editor-header, .settings-panel__title, .condition-branch__header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }.approval-flow-page h2, .flow-card h3, .settings-panel h3 { margin: 0; }.approval-flow-page p, .flow-card p { color: #64748b; }.message { margin-bottom: 12px; }.full-width { width: 100%; }.state-panel { padding: 40px; border: 1px dashed #cbd5e1; border-radius: 10px; color: #64748b; text-align: center; }.flow-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }.flow-card { display: grid; gap: 12px; padding: 18px; border: 1px solid #dbe3ee; border-radius: 10px; background: #fff; }.flow-card__node-summary { margin: 0; }.editor-header { max-width: 860px; margin: 0 auto 16px; }.editor-layout { display: grid; grid-template-columns: minmax(0, 1fr) 410px; min-height: calc(100vh - 180px); border: 1px solid #dbe3ee; border-radius: 12px; overflow: hidden; }.canvas-panel { padding: 20px; background: #f8fafc; }.node-tools { display: flex; flex-wrap: wrap; gap: 8px; }.canvas-tip { font-size: 13px; }.flow-canvas { display: flex; flex-direction: column; align-items: center; padding: 28px; overflow: auto; }.canvas-node { width: 220px; padding: 12px 16px; border: 1px solid #94a3b8; border-radius: 8px; background: #fff; color: #0f172a; cursor: pointer; }.canvas-node small, .canvas-node strong, .canvas-node em { display: block; }.canvas-node small, .canvas-node em { color: #64748b; font-size: 12px; font-style: normal; }.canvas-node.active { outline: 3px solid #93c5fd; border-color: #2563eb; }.canvas-node.draggable { cursor: grab; }.canvas-node--start, .canvas-node--end { border-radius: 24px; }.canvas-node--condition { border-color: #d97706; background: #fffbeb; }.canvas-node--copy { border-color: #7c3aed; background: #f5f3ff; }.flow-connector-wrap { display: flex; flex-direction: column; align-items: center; }.flow-connector { position: relative; width: 2px; height: 30px; background: #cbd5e1; }.flow-connector::after { position: absolute; right: 0; bottom: -1px; left: 0; width: 0; height: 0; margin: auto; border-top: 7px solid #94a3b8; border-right: 5px solid transparent; border-left: 5px solid transparent; content: ''; }.drop-slot { height: 18px; width: 220px; color: transparent; font-size: 12px; text-align: center; transition: all .15s ease; }.drop-slot.active { height: 32px; color: #2563eb; border: 1px dashed #60a5fa; border-radius: 6px; background: #eff6ff; }.condition-branches { position: relative; display: flex; justify-content: center; gap: 20px; width: min(100%, 620px); padding-top: 30px; margin: 0 0 4px; }.condition-branches::before { position: absolute; top: 0; left: 50%; width: 2px; height: 15px; background: #cbd5e1; content: ''; }.condition-branches::after { position: absolute; top: 14px; right: 16%; left: 16%; height: 2px; background: #cbd5e1; content: ''; }.condition-branch-track { position: relative; display: flex; flex: 1; max-width: 250px; flex-direction: column; align-items: stretch; }.condition-branch-track::before { position: absolute; top: -17px; left: 50%; width: 2px; height: 17px; background: #cbd5e1; content: ''; }.condition-branch-card { position: relative; display: flex; min-height: 66px; flex-direction: column; justify-content: center; gap: 5px; padding: 12px 14px; border: 1px solid #c4b5fd; border-radius: 10px; background: #fff; box-shadow: 0 5px 14px rgb(15 23 42 / 6%); }.condition-branch-track::after { display: block; width: 2px; height: 30px; margin: 0 auto; background: #cbd5e1; content: ''; }.condition-branch-card span { color: #64748b; font-size: 12px; }.flow-connector--merge { position: relative; height: 34px; }.flow-connector--merge::before { position: absolute; top: 0; right: 16%; left: 16%; height: 2px; background: #cbd5e1; content: ''; }.settings-panel { padding: 20px; border-left: 1px solid #dbe3ee; background: #fff; overflow-y: auto; }.condition-header { display: flex; justify-content: space-between; margin-bottom: 8px; }.condition-branch { padding: 12px; margin-bottom: 12px; border: 1px solid #dbe3ee; border-radius: 8px; }.condition-branch__header { margin-bottom: 8px; }.condition-rule { display: grid; grid-template-columns: 1fr 90px minmax(120px, 1fr) auto; gap: 8px; margin-bottom: 10px; align-items: center; }.condition-field, .condition-operator { min-width: 0; }.else-tip { margin: 0; font-size: 13px; }.condition-rule :deep(.el-date-editor) { width: 100%; }
.condition-branch-card::after { position: absolute; bottom: -37px; left: 50%; width: 0; height: 0; border-top: 7px solid #94a3b8; border-right: 5px solid transparent; border-left: 5px solid transparent; content: ''; transform: translateX(-50%); }.flow-connector--merge::after { bottom: -1px; }.flow-connector--merge .drop-slot { position: relative; z-index: 2; margin: 2px auto 0; }
.branch-hint { padding: 8px 12px; border: 1px solid #c4b5fd; border-radius: 6px; background: #f5f3ff; color: #6d28d9; font-size: 13px; }.condition-branch-card { cursor: pointer; transition: border-color .15s ease, box-shadow .15s ease; }.condition-branch-card.selected { border-color: #7c3aed; box-shadow: 0 0 0 3px rgb(124 58 237 / 12%), 0 5px 14px rgb(15 23 42 / 6%); }.condition-branch-card em { color: #7c3aed; font-size: 11px; font-style: normal; }.canvas-node em { margin-top: 4px; }
.condition-branches { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 250px)); align-items: start; justify-content: center; gap: 28px; width: min(100%, 820px); padding-top: 34px; }.condition-branches::before { top: 0; height: 18px; }.condition-branches::after { top: 17px; right: 12.5%; left: 12.5%; }.condition-branch-track { max-width: none; min-width: 0; }.condition-branch-track::before { top: -18px; height: 18px; }.condition-branch-track::after { height: 34px; }.condition-branch-card::after { bottom: -41px; }.flow-connector--merge { width: min(100%, 820px); height: 58px; background: linear-gradient(#cbd5e1, #cbd5e1) center top / 2px 58px no-repeat; }.flow-connector--merge::before { top: 0; right: 12.5%; left: 12.5%; }.flow-connector--merge::after { right: auto; bottom: -1px; left: 50%; margin: 0; transform: translateX(-50%); }.flow-connector--merge .drop-slot { position: absolute; top: 16px; left: 50%; margin: 0; transform: translateX(-50%); }
.condition-branch-track { align-items: center; }.branch-node-connector { position: relative; width: 2px; height: 30px; background: #cbd5e1; }.branch-node-connector::after { position: absolute; right: 0; bottom: -1px; left: 0; width: 0; height: 0; margin: auto; border-top: 7px solid #94a3b8; border-right: 5px solid transparent; border-left: 5px solid transparent; content: ''; }.canvas-node--branch { width: 100%; min-width: 0; border-color: #60a5fa; }
.branch-drop-slot { width: 100%; min-height: 28px; margin-top: 10px; border: 1px dashed transparent; border-radius: 6px; color: transparent; font-size: 12px; line-height: 26px; text-align: center; transition: all .15s ease; }.branch-drop-slot.active { border-color: #8b5cf6; background: #f5f3ff; color: #6d28d9; }
.editor-header__actions { display: flex; flex-shrink: 0; gap: 8px; }
.approver-option-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-height: 360px; overflow-y: auto; padding: 8px; }.approver-option-list :deep(.el-checkbox) { margin-right: 0; }
.condition-rule { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 10px 0; }.condition-rule .condition-field { grid-column: 1 / -1; width: 100%; }.condition-rule .condition-operator { min-width: 0; width: 100%; }.condition-rule :deep(.el-date-editor), .condition-rule > .el-input { width: 100%; }.condition-rule > .el-button { white-space: nowrap; }
.approver-select-line { display: flex; align-items: flex-start; gap: 8px; width: 100%; }.approver-select-line .el-button { flex: 0 0 auto; }.approver-picker__summary { margin: 14px 0 8px; color: #64748b; font-size: 13px; }.approver-picker .approver-option-list { max-height: 440px; margin-top: 8px; border: 1px solid #e2e8f0; border-radius: 8px; }

.flow-connector,
.branch-node-connector,
.condition-branches::before,
.condition-branches::after,
.condition-branch-track::before,
.condition-branch-track::after,
.branch-drop-slot::before,
.flow-connector--merge {
  background-color: #cbd5e1;
}

.flow-connector,
.branch-node-connector {
  width: 2px;
}

.flow-connector {
  height: 44px;
}

.flow-connector::after,
.branch-node-connector::after,
.condition-branch-card::before,
.branch-drop-slot:not(.has-node)::after {
  right: auto;
  bottom: -6px;
  left: 50%;
  margin: 0;
  transform: translateX(-50%);
}

.condition-branches {
  display: grid;
  grid-template-columns: repeat(var(--branch-count), 220px);
  align-items: stretch;
  gap: 28px;
  width: fit-content;
  max-width: none;
  padding-top: 36px;
  margin: 0;
}

.condition-branches::before {
  top: 0;
  left: 50%;
  width: 2px;
  height: 18px;
}

.condition-branches::after {
  top: 17px;
  right: var(--branch-line-inset);
  left: var(--branch-line-inset);
  height: 2px;
}

.condition-branch-track {
  display: flex;
  width: 220px;
  min-width: 0;
  max-width: none;
  align-items: stretch;
}

.condition-branch-track::before {
  top: -19px;
  left: 50%;
  width: 2px;
  height: 19px;
}

.condition-branch-track::after {
  display: block;
  width: 2px;
  height: 44px;
  margin: auto auto 0;
}

.condition-branch-track:not(.has-node)::after {
  display: none;
}

.condition-branch-card::before {
  position: absolute;
  top: -7px;
  width: 0;
  height: 0;
  border-top: 7px solid #94a3b8;
  border-right: 5px solid transparent;
  border-left: 5px solid transparent;
  content: '';
}

.condition-branch-card::after {
  display: none;
}

.branch-drop-slot {
  position: relative;
  min-height: 28px;
  margin-top: 0;
}

.branch-drop-slot::before {
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 100%;
  content: '';
  transform: translateX(-50%);
}

.branch-drop-slot:not(.has-node)::after {
  position: absolute;
  width: 0;
  height: 0;
  border-top: 7px solid #94a3b8;
  border-right: 5px solid transparent;
  border-left: 5px solid transparent;
  content: '';
}

.condition-branch-track:not(.has-node) .branch-drop-slot {
  min-height: 44px;
}

.flow-connector--merge {
  position: relative;
  width: fit-content;
  height: 56px;
  background-color: transparent;
  background-image: linear-gradient(#cbd5e1, #cbd5e1);
  background-position: center top;
  background-size: 2px 56px;
  background-repeat: no-repeat;
}

.flow-connector--merge::before {
  top: 0;
  right: var(--branch-line-inset);
  left: var(--branch-line-inset);
  height: 2px;
}

.flow-connector--merge::after {
  right: auto;
  bottom: -6px;
  left: 50%;
  margin: 0;
  transform: translateX(-50%);
}

.flow-connector--merge .drop-slot {
  top: 16px;
}

.flow-connector-wrap .drop-slot:not(.active) {
  height: 0;
}

.condition-branch-track {
  align-items: center;
}

.condition-branch-track::after {
  display: block;
  flex: 1 1 auto;
  width: 2px;
  height: auto;
  min-height: 40px;
  margin: 0 auto;
}

.condition-branch-track:not(.has-node)::after {
  display: block;
}

.branch-drop-slot {
  min-height: 0;
  height: 0;
  margin: 0;
  overflow: visible;
}

.branch-drop-slot::before,
.branch-drop-slot:not(.has-node)::after {
  display: none;
}

.branch-drop-slot.active {
  min-height: 28px;
  height: 28px;
  margin-top: 10px;
}

.branch-drop-slot.active::before {
  display: block;
  height: 100%;
}

.flow-connector--merge .drop-slot:not(.active) {
  display: none;
}

.canvas-node.incomplete {
  border-color: #ef4444;
  box-shadow: 0 0 0 2px rgb(239 68 68 / 14%);
}

.canvas-node.incomplete small {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #dc2626;
}

.node-warning {
  display: inline-flex;
  width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
}

.condition-rule.incomplete :deep(.el-select__wrapper),
.condition-rule.incomplete :deep(.el-input__wrapper),
.condition-rule.incomplete :deep(.el-date-editor.el-input__wrapper) {
  box-shadow: 0 0 0 1px #ef4444 inset;
}

.approval-flow-editor-dialog :deep(.el-dialog__body) {
  height: calc(100vh - 56px);
  padding: 0;
  overflow: hidden;
}

.editor-header {
  position: sticky;
  z-index: 5;
  top: 0;
  max-width: none;
  margin: 0;
  padding: 16px max(24px, calc((100% - 860px) / 2));
  border-bottom: 1px solid #dbe3ee;
  background: #fff;
}

.editor-layout {
  height: calc(100% - 74px);
  min-height: 0;
  border: 0;
  border-radius: 0;
}

.canvas-panel {
  min-height: 0;
  overflow: auto;
}

.settings-panel {
  position: sticky;
  top: 0;
  min-height: 0;
  overflow-y: auto;
}

.condition-branch-track {
  min-width: 220px;
  min-height: var(--branch-track-height);
}

.condition-branch-card {
  box-sizing: border-box;
  width: 220px;
  min-width: 220px;
  max-width: 220px;
}

.condition-branch-card.selected {
  box-shadow: inset 0 0 0 2px #7c3aed, 0 5px 14px rgb(15 23 42 / 6%);
}

.branch-node-drop-slot {
  width: 100%;
  height: 0;
  color: transparent;
  font-size: 12px;
  line-height: 26px;
  text-align: center;
  transition: height .15s ease, border-color .15s ease, background .15s ease;
}

.branch-node-drop-slot.active {
  height: 28px;
  margin: 8px 0;
  border: 1px dashed #8b5cf6;
  border-radius: 6px;
  background: #f5f3ff;
  color: #6d28d9;
}

.branch-node-drop-slot--end.active {
  margin-bottom: 0;
}

.condition-branches {
  padding-top: 52px;
}

.condition-branches::before {
  height: 24px;
}

.condition-branches::after {
  top: 23px;
}

.condition-branch-track::before {
  top: -29px;
  height: 20px;
}

.condition-branch-track::after {
  display: none;
}

.branch-tail-connector {
  display: block;
  flex: 1 1 auto;
  width: 2px;
  min-height: 56px;
  margin: 0 auto;
  background: #cbd5e1;
}

.flow-connector::after,
.branch-node-connector::after,
.flow-connector--merge::after {
  bottom: 8px;
}

.condition-branch-card::before {
  top: -16px;
}
@media (max-width: 800px) { .editor-layout { grid-template-columns: 1fr; }.settings-panel { border-top: 1px solid #dbe3ee; border-left: 0; }.approval-flow-page { padding: 16px; }.condition-rule { grid-template-columns: 1fr; } }
</style>
