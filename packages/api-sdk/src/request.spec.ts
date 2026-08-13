import { describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { ApiRequestError, createApiClient, setApiRequestErrorHandler, unwrapApiEnvelope } from './request'

describe('api request helpers', () => {
  it('unwraps the backend response envelope', () => {
    expect(unwrapApiEnvelope({ code: '1', message: '', success: true, data: { id: 1 } })).toEqual({ id: 1 })
  })

  it('raises a typed error for a business failure', () => {
    expect(() => unwrapApiEnvelope({ code: 'E_AUTH', message: '无权限', success: false, data: null })).toThrow(ApiRequestError)
    expect(() => unwrapApiEnvelope({ code: 'E_AUTH', message: '无权限', success: false, data: null })).toThrow('无权限')
  })

  it('notifies the registered handler when a request fails', async () => {
    const errorHandler = vi.fn()
    const client = createApiClient({ adapter: async () => ({
      data: { code: 'E_AUTH', message: '无权限', success: false, data: null },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as never,
    }) })

    setApiRequestErrorHandler(errorHandler)
    await expect(client.get('/test')).rejects.toThrow('无权限')
    expect(errorHandler).toHaveBeenCalledWith(expect.objectContaining({ message: '无权限', code: 'E_AUTH' }))
    setApiRequestErrorHandler()
  })

  it('notifies the registered handler with a backend HTTP error message', async () => {
    const errorHandler = vi.fn()
    const client = createApiClient({ adapter: async config => Promise.reject(new AxiosError('Request failed with status code 400', 'ERR_BAD_REQUEST', config, undefined, {
      data: { code: 400, message: '采购产品不能为空', success: false, data: null },
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config,
    })) })

    setApiRequestErrorHandler(errorHandler)
    await expect(client.post('/test')).rejects.toThrow('采购产品不能为空')
    expect(errorHandler).toHaveBeenCalledWith(expect.objectContaining({ message: '采购产品不能为空', code: 400, status: 400 }))
    setApiRequestErrorHandler()
  })
})
