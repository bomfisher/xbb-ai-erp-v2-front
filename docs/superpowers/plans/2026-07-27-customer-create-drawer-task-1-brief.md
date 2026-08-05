### Task 1: 建立动态表单协议工具与失败测试

**Files:**
- Modify: `apps/admin-web/src/components/list/types.ts`
- Create: `apps/admin-web/src/components/form/formSchema.ts`
- Test: `apps/admin-web/src/components/form/formSchema.spec.ts`

**Interfaces:**
- Consumes: 后端通用包装 `{"code":"1","message":"","success":true,"data":{}}`
- Produces: `ApiEnvelope<T>`、`SaveItemPayload<T>`、`FormSectionKey`、`FormSectionDescriptor`、`unwrapApiEnvelope<T>()`、`groupFieldsBySection()`、`readFieldValue()`、`resolveFieldKind()`

- [ ] **Step 1: 先写失败测试，锁定协议拆包与字段分组行为**

```ts
import { describe, expect, it } from 'vitest'
import {
  groupFieldsBySection,
  readFieldValue,
  resolveFieldKind,
  unwrapApiEnvelope,
} from './formSchema'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'addresses.detailAddress', attrName: '联系地址', fieldType: '101', required: 0, editable: 1, itemList: [] },
]

const payload = {
  headList,
  data: {
    main: { customerName: '杭州客户' },
    contacts: [{ contactName: '张三' }],
    addresses: [{ detailAddress: '滨江区' }],
    bankAccounts: [],
    invoiceProfiles: [],
  },
}

describe('formSchema', () => {
  it('unwraps latest api envelope and returns business payload', () => {
    const result = unwrapApiEnvelope({
      code: '1',
      message: '',
      success: true,
      data: payload,
    })

    expect(result.headList).toHaveLength(3)
    expect(result.data.main.customerName).toBe('杭州客户')
  })

  it('groups fields by attr prefix in backend order', () => {
    const sections = groupFieldsBySection(headList)

    expect(sections.map(section => section.key)).toEqual(['main', 'contacts', 'addresses'])
    expect(sections[0].fields[0].attr).toBe('main.customerName')
    expect(sections[2].title).toBe('地址')
  })

  it('reads nested object and array values by attr path', () => {
    expect(readFieldValue(payload.data, 'main.customerName')).toBe('杭州客户')
    expect(readFieldValue(payload.data, 'contacts.contactName', 0)).toBe('张三')
    expect(readFieldValue(payload.data, 'addresses.detailAddress', 0)).toBe('滨江区')
  })

  it('falls back to readonly text for unsupported field kinds', () => {
    expect(resolveFieldKind('1')).toBe('text')
    expect(resolveFieldKind('8')).toBe('select')
    expect(resolveFieldKind('101')).toBe('readonly')
  })
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/formSchema.spec.ts`
Expected: FAIL，报错指向 `./formSchema` 尚不存在，或导出的协议函数未定义。

- [ ] **Step 3: 写最小类型与协议工具实现**

`apps/admin-web/src/components/list/types.ts`

```ts
export type FilterField = {
  attr: string
  attrName: string
  fieldType: number
}

export type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
}

export type FieldOptionItem = {
  itemCode?: string
  itemName?: string
  label?: string
  value?: string
}

export type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}

export type ApiEnvelope<T> = {
  code: string
  message: string
  success: boolean
  data: T
}

export type SaveItemFormData = {
  main: Record<string, unknown>
  contacts: Record<string, unknown>[]
  addresses: Record<string, unknown>[]
  bankAccounts: Record<string, unknown>[]
  invoiceProfiles: Record<string, unknown>[]
}

export type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  data: T
}
```

`apps/admin-web/src/components/form/formSchema.ts`

```ts
import type { ApiEnvelope, HeaderField, SaveItemPayload } from '../list/types'

export type FormSectionKey = 'main' | 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles'

export type FormSectionDescriptor = {
  key: FormSectionKey
  title: string
  fields: HeaderField[]
}

const SECTION_TITLES: Record<FormSectionKey, string> = {
  main: '基础信息',
  contacts: '联系人',
  addresses: '地址',
  bankAccounts: '银行账户',
  invoiceProfiles: '开票信息',
}

export function unwrapApiEnvelope<T>(payload: ApiEnvelope<T>): T {
  return payload.data
}

export function groupFieldsBySection(fields: HeaderField[]): FormSectionDescriptor[] {
  const orderedKeys: FormSectionKey[] = ['main', 'contacts', 'addresses', 'bankAccounts', 'invoiceProfiles']
  const grouped = new Map<FormSectionKey, HeaderField[]>()

  for (const field of fields) {
    const key = field.attr.split('.')[0] as FormSectionKey
    if (!orderedKeys.includes(key)) {
      continue
    }
    const current = grouped.get(key) ?? []
    current.push(field)
    grouped.set(key, current)
  }

  return orderedKeys
    .filter(key => (grouped.get(key) ?? []).length > 0)
    .map(key => ({
      key,
      title: SECTION_TITLES[key],
      fields: grouped.get(key) ?? [],
    }))
}

export function readFieldValue(
  source: SaveItemPayload['data'],
  attr: string,
  rowIndex = 0,
): unknown {
  const [sectionKey, fieldKey] = attr.split('.')
  if (sectionKey === 'main') {
    return source.main?.[fieldKey]
  }

  const collection = source[sectionKey as keyof SaveItemPayload['data']]
  if (!Array.isArray(collection)) {
    return undefined
  }

  return collection[rowIndex]?.[fieldKey]
}

export function resolveFieldKind(fieldType: string): 'text' | 'select' | 'readonly' {
  if (fieldType === '1') {
    return 'text'
  }
  if (fieldType === '8') {
    return 'select'
  }
  return 'readonly'
}
```

- [ ] **Step 4: 运行协议测试，确认转绿**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/formSchema.spec.ts`
Expected: PASS，4 个用例全部通过。

- [ ] **Step 5: 提交这一小步**

本会话禁止提交 commit，改为：保留本地改动并在报告中说明未提交。
