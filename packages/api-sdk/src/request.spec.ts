import { describe, expect, it } from 'vitest'
import { ApiRequestError, unwrapApiEnvelope } from './request'

describe('api request helpers', () => {
  it('unwraps the backend response envelope', () => {
    expect(unwrapApiEnvelope({ code: '1', message: '', success: true, data: { id: 1 } })).toEqual({ id: 1 })
  })

  it('raises a typed error for a business failure', () => {
    expect(() => unwrapApiEnvelope({ code: 'E_AUTH', message: '无权限', success: false, data: null })).toThrow(ApiRequestError)
    expect(() => unwrapApiEnvelope({ code: 'E_AUTH', message: '无权限', success: false, data: null })).toThrow('无权限')
  })
})
