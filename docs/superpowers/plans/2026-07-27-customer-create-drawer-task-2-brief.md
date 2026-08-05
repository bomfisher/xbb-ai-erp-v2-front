### Task 2: 落地公共抽屉壳与动态表单组件

**Files:**
- Create: `apps/admin-web/src/components/form/FormDrawerShell.vue`
- Create: `apps/admin-web/src/components/form/FormDrawerShell.spec.ts`
- Create: `apps/admin-web/src/components/form/DynamicFormField.vue`
- Create: `apps/admin-web/src/components/form/DynamicFormSection.vue`
- Test: `apps/admin-web/src/components/form/DynamicFormSection.spec.ts`
- Modify: `apps/admin-web/src/styles/admin-shell.css`

**Interfaces:**
- Consumes: `FormSectionDescriptor[]`、`SaveItemPayload['data']`、`HeaderField[]`
- Produces: `FormDrawerShell` props `open/loading/errorMessage/title/description` 与 emits `close`; `DynamicFormSection` props `headList/formData`

- [ ] **Step 1: 先写抽屉壳和动态表单的失败测试**

`apps/admin-web/src/components/form/FormDrawerShell.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormDrawerShell from './FormDrawerShell.vue'

describe('FormDrawerShell', () => {
  it('renders title and emits close when cancel button is clicked', async () => {
    const wrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '侧开抽屉承载客户新建表单。',
        loading: false,
        errorMessage: '',
      },
      slots: {
        default: '<div class="inner-body">body</div>',
      },
    })

    expect(wrapper.text()).toContain('客户新建')
    await wrapper.get('.form-drawer__cancel').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('renders loading and error states inside drawer body', () => {
    const loadingWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: true,
        errorMessage: '',
      },
    })
    expect(loadingWrapper.text()).toContain('新建页加载中')

    const errorWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: false,
        errorMessage: '请求失败：500',
      },
    })
    expect(errorWrapper.text()).toContain('请求失败：500')
  })
})
```

`apps/admin-web/src/components/form/DynamicFormSection.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicFormSection from './DynamicFormSection.vue'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'main.customerType', attrName: '客户类型', fieldType: '8', required: 0, editable: 0, itemList: [{ itemCode: 'A', itemName: '普通客户' }] },
]

const formData = {
  main: { customerName: '杭州客户', customerType: 'A' },
  contacts: [{ contactName: '张三' }],
  addresses: [],
  bankAccounts: [],
  invoiceProfiles: [],
}

describe('DynamicFormSection', () => {
  it('renders sections, values, required marks and disabled state', () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList, formData },
    })

    expect(wrapper.text()).toContain('基础信息')
    expect(wrapper.text()).toContain('联系人')
    expect(wrapper.text()).toContain('客户名称')
    expect(wrapper.text()).toContain('杭州客户')
    expect(wrapper.text()).toContain('张三')
    expect(wrapper.find('[data-field="main.customerType"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.dynamic-form__required').exists()).toBe(true)
  })
})
```

- [ ] **Step 2: 运行组件测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
Expected: FAIL，报错指向组件文件尚不存在。

- [ ] **Step 3: 写最小公共抽屉壳与字段渲染实现**

`apps/admin-web/src/components/form/FormDrawerShell.vue`

```vue
<script setup lang="ts">
defineProps<{
  open: boolean
  title: string
  description: string
  loading: boolean
  errorMessage: string
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="form-drawer">
      <button class="form-drawer__backdrop" type="button" @click="emit('close')" />
      <aside class="form-drawer__panel" aria-label="新建抽屉">
        <header class="form-drawer__header">
          <div class="section-head">
            <h2>{{ title }}</h2>
            <p>{{ description }}</p>
          </div>
          <button class="ghost-btn form-drawer__cancel" type="button" @click="emit('close')">关闭</button>
        </header>

        <div v-if="loading" class="form-drawer__state">新建页加载中</div>
        <div v-else-if="errorMessage" class="form-drawer__state">{{ errorMessage }}</div>
        <div v-else class="form-drawer__body">
          <slot />
        </div>
      </aside>
    </div>
  </Teleport>
</template>
```

`apps/admin-web/src/components/form/DynamicFormField.vue`

```vue
<script setup lang="ts">
import type { HeaderField, SaveItemPayload } from '../list/types'
import { readFieldValue, resolveFieldKind } from './formSchema'

const props = defineProps<{
  field: HeaderField
  formData: SaveItemPayload['data']
  rowIndex?: number
}>()

const value = readFieldValue(props.formData, props.field.attr, props.rowIndex ?? 0)
const fieldKind = resolveFieldKind(props.field.fieldType)
</script>

<template>
  <div class="label-block dynamic-form__field" :data-field="field.attr">
    <label>
      {{ field.attrName }}
      <span v-if="field.required === 1" class="dynamic-form__required">*</span>
    </label>

    <input
      v-if="fieldKind === 'text'"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      readonly
    />

    <select
      v-else-if="fieldKind === 'select'"
      class="select"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
    >
      <option
        v-for="item in field.itemList"
        :key="item.itemCode ?? item.value ?? item.itemName ?? item.label"
        :value="item.itemCode ?? item.value ?? ''"
      >
        {{ item.itemName ?? item.label ?? '' }}
      </option>
    </select>

    <div v-else class="field dynamic-form__readonly">
      {{ String(value ?? '—') }}
    </div>
  </div>
</template>
```

`apps/admin-web/src/components/form/DynamicFormSection.vue`

```vue
<script setup lang="ts">
import type { HeaderField, SaveItemPayload } from '../list/types'
import { groupFieldsBySection } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'

const props = defineProps<{
  headList: HeaderField[]
  formData: SaveItemPayload['data']
}>()

const sections = groupFieldsBySection(props.headList)
</script>

<template>
  <div class="dynamic-form">
    <section v-for="section in sections" :key="section.key" class="surface-card dynamic-form__section">
      <div class="section-head">
        <h3>{{ section.title }}</h3>
      </div>

      <template v-if="section.key === 'main'">
        <div class="form-grid">
          <DynamicFormField
            v-for="field in section.fields"
            :key="field.attr"
            :field="field"
            :form-data="formData"
          />
        </div>
      </template>

      <template v-else>
        <div
          v-for="(row, rowIndex) in formData[section.key]"
          :key="`${section.key}-${rowIndex}`"
          class="form-grid dynamic-form__row"
        >
          <DynamicFormField
            v-for="field in section.fields"
            :key="`${field.attr}-${rowIndex}`"
            :field="field"
            :form-data="formData"
            :row-index="rowIndex"
          />
        </div>
      </template>
    </section>
  </div>
</template>
```

`apps/admin-web/src/styles/admin-shell.css`

```css
.form-drawer {
  position: fixed;
  inset: 0;
  z-index: 40;
}

.form-drawer__backdrop {
  position: absolute;
  inset: 0;
  border: 0;
  background: rgba(15, 23, 42, 0.28);
}

.form-drawer__panel {
  position: absolute;
  top: 0;
  right: 0;
  width: min(720px, 100vw);
  height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 0;
  padding: 24px;
  background: var(--bg-panel);
  border-left: 1px solid var(--line);
  box-shadow: var(--shadow-pop);
  overflow: auto;
}

.form-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.form-drawer__body,
.form-drawer__state,
.dynamic-form {
  display: grid;
  gap: 16px;
}

.dynamic-form__section h3 {
  margin: 0;
  font-size: 18px;
}

.dynamic-form__required {
  color: var(--danger);
}

.dynamic-form__readonly {
  display: flex;
  align-items: center;
  color: var(--text-sub);
}
```

- [ ] **Step 4: 运行组件测试，确认转绿**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
Expected: PASS，抽屉壳与动态表单的 3 个用例全部通过。

- [ ] **Step 5: 提交这一小步**

本会话禁止提交 commit，改为：保留本地改动并在报告中说明未提交。
