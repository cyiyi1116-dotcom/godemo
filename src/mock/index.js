import { handleRequest } from './server'

export { resetMockDb } from './db'

/**
 * 把 mock 服务挂到 axios 的 adapter 上：
 * 请求不发出网络，直接返回和真实后端一致的 { code, message, data }。
 * 切换到真实后端时把 VITE_USE_MOCK 置为 false 即可，业务代码零改动。
 */
export function installMock(http) {
  http.defaults.adapter = async (config) => {
    const delay = 120 + Math.floor(Math.random() * 180)
    await new Promise((resolve) => setTimeout(resolve, delay))

    const { status, body } = handleRequest(config)
    return {
      data: body,
      status,
      statusText: status === 200 ? 'OK' : 'ERROR',
      headers: {},
      config,
      request: {},
    }
  }
}
