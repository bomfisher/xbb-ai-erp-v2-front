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
