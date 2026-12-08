import axios from 'axios'
import { installMock } from '@/mock'
import { ApiError } from './errors'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000,
  withCredentials: true,
  // 业务错误统一走 body.code，HTTP 状态只用于 401/403/429 语义
  validateStatus: () => true,
})

if (USE_MOCK) {
  installMock(http)
}

let lastUnauthorizedAt = 0
function notifyUnauthorized() {
  const t = Date.now()
  if (t - lastUnauthorizedAt < 500) return
  lastUnauthorizedAt = t
  window.dispatchEvent(new CustomEvent('app:unauthorized'))
}

http.interceptors.response.use(
  (res) => {
    const body = res.data

    if (res.status === 401 || body?.code === 20001) {
      notifyUnauthorized()
      return Promise.reject(new ApiError(20001, body?.message || '登录已过期，请重新登录', 401))
    }

    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) return body.data
      return Promise.reject(new ApiError(body.code, body.message))
    }

    return body
  },
  (err) => {
    if (err.code === 'ECONNABORTED') {
      return Promise.reject(new ApiError(-1, '请求超时，请稍后重试'))
    }
    return Promise.reject(new ApiError(-1, '网络异常，请检查服务是否启动'))
  },
)

export default http
