import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type CreateAxiosDefaults,
} from 'axios'

export type ApiEnvelope<T> = {
  code: string | number
  message: string
  success?: boolean
  data: T
}

export type RequestConfig = AxiosRequestConfig

export type ApiClientOptions = CreateAxiosDefaults & {
  tokenResolver?: () => string | undefined
}

type ApiRequestErrorHandler = (error: ApiRequestError) => void

let apiRequestErrorHandler: ApiRequestErrorHandler | undefined

export function setApiRequestErrorHandler(handler?: ApiRequestErrorHandler) {
  apiRequestErrorHandler = handler
}

export class ApiRequestError extends Error {
  readonly code?: string | number
  readonly status?: number

  constructor(message: string, options: { code?: string | number; status?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause })
    this.name = 'ApiRequestError'
    this.code = options.code
    this.status = options.status
  }
}

function notifyApiRequestError(error: ApiRequestError) {
  apiRequestErrorHandler?.(error)
}

export function unwrapApiEnvelope<T>(payload: ApiEnvelope<T>): T {
  if (payload.success === false) {
    throw new ApiRequestError(payload.message || '接口请求失败', { code: payload.code })
  }

  return payload.data
}

export type ApiClient = {
  instance: AxiosInstance
  request<T>(config: RequestConfig): Promise<T>
  get<T>(url: string, config?: RequestConfig): Promise<T>
  post<T>(url: string, data?: unknown, config?: RequestConfig): Promise<T>
}

function normalizeRequestError(error: unknown): ApiRequestError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<Partial<ApiEnvelope<unknown>>>
    const responseData = axiosError.response?.data
    return new ApiRequestError(responseData?.message || axiosError.message || '网络请求失败', {
      code: responseData?.code,
      status: axiosError.response?.status,
      cause: error,
    })
  }

  return new ApiRequestError(error instanceof Error ? error.message : '网络请求失败', { cause: error })
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const { tokenResolver, ...axiosOptions } = options
  const instance = axios.create({
    timeout: 15_000,
    headers: { 'Content-Type': 'application/json' },
    ...axiosOptions,
  })

  instance.interceptors.request.use(config => {
    const token = tokenResolver?.()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  async function request<T>(config: RequestConfig): Promise<T> {
    try {
      const response = await instance.request<ApiEnvelope<T>>(config)
      return unwrapApiEnvelope(response.data)
    } catch (error) {
      if (error instanceof ApiRequestError) {
        notifyApiRequestError(error)
        throw error
      }
      const requestError = normalizeRequestError(error)
      notifyApiRequestError(requestError)
      throw requestError
    }
  }

  return {
    instance,
    request,
    get: (url, config) => request({ ...config, method: 'GET', url }),
    post: (url, data, config) => request({ ...config, method: 'POST', url, data }),
  }
}

export const apiClient = createApiClient()

export function request<T>(config: RequestConfig): Promise<T> {
  return apiClient.request<T>(config)
}

export function get<T>(url: string, config?: RequestConfig): Promise<T> {
  return apiClient.get<T>(url, config)
}

export function post<T>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
  return apiClient.post<T>(url, data, config)
}
