export class ApiError extends Error {
  constructor(code, message, httpStatus = 200) {
    super(message || '请求失败')
    this.name = 'ApiError'
    this.code = code
    this.httpStatus = httpStatus
  }
}

export function isApiError(err) {
  return err instanceof ApiError
}
