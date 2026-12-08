export const EVENT_STATUS = {
  0: { label: '草稿', tag: 'info' },
  1: { label: '报名中', tag: 'success' },
  2: { label: '已截止', tag: 'info' },
}

export const APPLY_STATUS = {
  FORMAL: { label: '正式报名', tag: 'success', short: '正式' },
  WAITLIST: { label: '候补中', tag: 'warning', short: '候补' },
  CANCELED: { label: '已取消', tag: 'info', short: '已取消' },
}

export const ERROR_TEXT = {
  10001: '参数校验失败',
  10002: '系统内部错误',
  10004: '请求过于频繁，请稍后再试',
  20001: '登录已过期，请重新登录',
  20003: '无权限访问该资源',
  60001: '活动不存在',
  60002: '活动未发布',
  60003: '报名已截止',
  60004: '报名记录不存在或无权访问',
  60005: '当前状态不允许取消',
  60006: '名额不能小于已报名人数',
  60007: '活动状态不允许该操作',
}

export function errorText(err) {
  if (!err) return '操作失败'
  if (err.message) return err.message
  return ERROR_TEXT[err.code] || '操作失败'
}
