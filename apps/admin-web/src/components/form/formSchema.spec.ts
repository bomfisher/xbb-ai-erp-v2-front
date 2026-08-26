import { describe, expect, it } from 'vitest'
import {
  buildSubmitFormData,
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
    sectionState: {
      contacts: 1,
      addresses: 1,
      bankAccounts: 0,
      invoiceProfiles: 0,
    },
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
    expect(sections[2].title).toBe('addresses')
  })

  it('uses form sections when they are returned by the backend', () => {
    const sections = groupFieldsBySection(headList, [
      { key: 'address', title: '地址信息', order: 20, fields: ['addresses.detailAddress'] },
      { key: 'basic', title: '基本信息', order: 10, columns: 2, fields: ['main.customerName'] },
    ])

    expect(sections.map(section => section.key)).toEqual(['basic', 'address', 'other'])
    expect(sections[0].columns).toBe(2)
    expect(sections[2].fields.map(field => field.attr)).toEqual(['contacts.contactName'])
  })

  it('reads nested object and array values by attr path', () => {
    expect(readFieldValue(payload.data, 'main.customerName')).toBe('杭州客户')
    expect(readFieldValue(payload.data, 'contacts.contactName', 0)).toBe('张三')
    expect(readFieldValue(payload.data, 'addresses.detailAddress', 0)).toBe('滨江区')
  })

  it('resolves field types, including metadata-driven sub tables', () => {
    expect(resolveFieldKind('1')).toBe('text')
    expect(resolveFieldKind('6')).toBe('date')
    expect(resolveFieldKind('7')).toBe('datetime')
    expect(resolveFieldKind('time')).toBe('datetime')
    expect(resolveFieldKind('8')).toBe('select')
    expect(resolveFieldKind('12')).toBe('business-select')
    expect(resolveFieldKind('16')).toBe('business-select')
    expect(resolveFieldKind('51')).toBe('business-select')
    expect(resolveFieldKind('input')).toBe('text')
    expect(resolveFieldKind('select')).toBe('select')
    expect(resolveFieldKind('business-select')).toBe('business-select')
    expect(resolveFieldKind('textarea')).toBe('text')
    expect(resolveFieldKind('19')).toBe('switch')
    expect(resolveFieldKind('49')).toBe('sub-table')
    expect(resolveFieldKind('SUB_ITEM')).toBe('sub-table')
    expect(resolveFieldKind('101')).toBe('readonly')
  })

  it('filters completely empty sub-item rows before submission', () => {
    const formData = {
      main: {},
      items: [
        { id: 1, name: '' },
        { name: '已填写子档' },
        { name: 0 },
      ],
      contacts: [],
      addresses: [],
      bankAccounts: [],
      invoiceProfiles: [],
      sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
    }
    const submitted = buildSubmitFormData(formData, [{
      attr: 'items', attrName: '子档', fieldType: '49', required: 0, editable: 1, itemList: [],
      subField: [{ attr: 'name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
    }])

    expect(submitted.items).toEqual([{ name: '已填写子档' }, { name: 0 }])
    expect(formData.items).toHaveLength(3)
  })

  it('submits untouched switches as the closed value', () => {
    const formData = {
      main: { defaultFlag: null },
      contacts: [{ name: '张三', defaultFlag: undefined }],
      addresses: [],
      bankAccounts: [],
      invoiceProfiles: [],
      sectionState: { contacts: 1, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
    }
    const submitted = buildSubmitFormData(formData, [
      { attr: 'main.defaultFlag', attrName: '默认账户', fieldType: 'SWITCH', required: 0, editable: 1, itemList: [] },
      {
        attr: 'contacts', attrName: '联系人', fieldType: '49', required: 0, editable: 1, itemList: [],
        subField: [
          { attr: 'name', attrName: '联系人名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
          { attr: 'defaultFlag', attrName: '默认联系人', fieldType: '19', required: 0, editable: 1, itemList: [] },
        ],
      },
    ])

    expect(submitted.main.defaultFlag).toBe('0')
    expect(submitted.contacts[0].defaultFlag).toBe('0')
  })
})
