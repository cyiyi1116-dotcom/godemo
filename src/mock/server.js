import { ApiError } from '@/api/errors'
import {
  getDb,
  persist,
  sweep,
  currentUser,
  loginUser,
  logoutUser,
  registerUser,
  publicUser,
  findEvent,
  remainingOf,
  queuePosition,
  toEventDTO,
  toMyApplication,
  snapshotOf,
  APPLY_STATUS_NAME,
} from './db'

const EVENT_STATUS_BY_NAME = { signing: 1, ended: 2 }

function ok(data) {
  return { status: 200, body: { code: 0, message: 'success', data } }
}

function fail(err) {
  if (err instanceof ApiError) {
    return {
      status: err.httpStatus || 200,
      body: { code: err.code, message: err.message, data: null },
    }
  }
  return { status: 500, body: { code: 10002, message: '系统内部错误', data: null } }
}

function parseBody(data) {
  if (!data) return {}
  if (typeof data === 'string') {
    try {
      return JSON.parse(data)
    } catch {
      return {}
    }
  }
  return data
}

function normalizePath(config) {
  const full = `${config.baseURL || ''}${config.url || ''}`
  let path = full.replace(/^https?:\/\/[^/]+/i, '')
  path = path.split('?')[0].replace(/\/+$/, '')
  const idx = path.indexOf('/api/')
  if (idx >= 0) path = path.slice(idx + 4)
  else if (path === '/api') path = '/'
  return path || '/'
}

function requireLogin() {
  const user = currentUser()
  if (!user) throw new ApiError(20001, '未登录或会话已过期', 401)
  return user
}

function paginate(list, params) {
  const page = Math.max(1, Number(params.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 10))
  const start = (page - 1) * pageSize
  return {
    list: list.slice(start, start + pageSize),
    total: list.length,
    page,
    pageSize,
  }
}

function statusFilter(params) {
  const raw = params.status
  if (raw === undefined || raw === null || raw === '') return null
  if (typeof raw === 'number') return raw
  const text = String(raw).trim()
  if (text in EVENT_STATUS_BY_NAME) return EVENT_STATUS_BY_NAME[text]
  const num = Number(text)
  return Number.isFinite(num) ? num : null
}

function isExpired(event) {
  return Date.now() >= Date.parse(event.deadline)
}

function listEvents(params) {
  let list = getDb().events.filter((e) => e.status !== 0)

  const status = statusFilter(params)
  if (status !== null) list = list.filter((e) => e.status === status)

  list = [...list].sort((a, b) => a.status - b.status || a.startTime.localeCompare(b.startTime))

  const page = paginate(list, params)
  return {
    list: page.list.map(toEventDTO),
    total: page.total,
    page: page.page,
    pageSize: page.pageSize,
  }
}

function getEventDetail(user, id) {
  const event = findEvent(id)
  if (!event || event.status === 0) throw new ApiError(60001, '活动不存在')

  let myApplication = null
  if (user) {
    const record = getDb().records.find((r) => r.userId === user.id && r.eventId === event.id)
    if (record) myApplication = toMyApplication(record)
  }

  return { ...toEventDTO(event), serverTime: Date.now(), myApplication }
}

function validateApplicant(payload) {
  const applicantName = String(payload.applicantName || '').trim()
  const phone = String(payload.phone || '').trim()
  const remark = String(payload.remark || '').trim()

  if (!applicantName) throw new ApiError(10001, '请填写报名姓名')
  if (applicantName.length > 64) throw new ApiError(10001, '姓名最多 64 个字符')
  if (!/^1[3-9]\d{9}$/.test(phone)) throw new ApiError(10001, '手机号格式不正确')
  if (remark.length > 255) throw new ApiError(10001, '备注最多 255 个字符')

  return { applicantName, phone, remark }
}

function applyToEvent(user, eventId, payload) {
  const event = findEvent(eventId)
  if (!event || event.status === 0) throw new ApiError(60001, '活动不存在')
  if (event.status === 2 || isExpired(event)) throw new ApiError(60003, '报名已截止')

  const st = getDb()
  const existing = st.records.find((r) => r.userId === user.id && r.eventId === event.id)
  if (existing) {
    if (existing.status === 3) throw new ApiError(60007, '已取消的报名不可重新提交')
    return {
      recordId: existing.id,
      status: APPLY_STATUS_NAME[existing.status],
      duplicated: true,
      remaining: remainingOf(event),
      serverTime: Date.now(),
    }
  }

  const applicant = validateApplicant(payload)
  const record = {
    id: st.nextRecordId++,
    userId: user.id,
    eventId: event.id,
    status: event.appliedCount < event.maxApply ? 1 : 2,
    ...applicant,
    snapshot: snapshotOf(event),
    createdAt: new Date().toISOString(),
    canceledAt: null,
  }

  if (record.status === 1) event.appliedCount += 1
  st.records.push(record)
  persist()

  if (record.status === 2) {
    return {
      recordId: record.id,
      status: 'WAITLIST',
      queuePosition: queuePosition(record),
      remaining: 0,
      serverTime: Date.now(),
    }
  }

  return {
    recordId: record.id,
    status: 'FORMAL',
    remaining: remainingOf(event),
    serverTime: Date.now(),
  }
}

function cancelApplication(user, recordId) {
  const st = getDb()
  const record = st.records.find((r) => r.id === Number(recordId))
  if (!record || record.userId !== user.id) {
    throw new ApiError(60004, '报名记录不存在或无权访问')
  }

  const event = findEvent(record.eventId)
  if (!event) throw new ApiError(60001, '活动不存在')

  // 已取消再次调用直接成功（幂等）
  if (record.status === 3) {
    return {
      recordId: record.id,
      status: 'CANCELED',
      remaining: remainingOf(event),
      serverTime: Date.now(),
    }
  }

  if (event.status !== 1 || isExpired(event)) {
    throw new ApiError(60005, '当前状态不允许取消')
  }

  let promoted = null
  const wasFormal = record.status === 1

  record.status = 3
  record.canceledAt = new Date().toISOString()

  if (wasFormal) {
    const head = st.records
      .filter((r) => r.eventId === event.id && r.status === 2)
      .sort((a, b) => a.id - b.id)[0]

    if (head) {
      head.status = 1
      promoted = { recordId: head.id, userId: head.userId }
    } else {
      event.appliedCount = Math.max(0, event.appliedCount - 1)
    }
  }

  persist()
  return {
    recordId: record.id,
    status: 'CANCELED',
    promoted,
    remaining: remainingOf(event),
    serverTime: Date.now(),
  }
}

function myApplications(user) {
  const list = getDb()
    .records.filter((r) => r.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toMyApplication)
  return { list, serverTime: Date.now() }
}

function updateProfile(user, payload) {
  const nickname = String(payload.nickname || '').trim()
  if (!nickname) throw new ApiError(10001, '请填写昵称')
  if (nickname.length > 32) throw new ApiError(10001, '昵称最多 32 个字符')

  user.nickname = nickname
  persist()
  return publicUser(user)
}

function changePassword(user, payload) {
  const currentPassword = String(payload.currentPassword || '')
  const newPassword = String(payload.newPassword || '')

  if (!currentPassword) throw new ApiError(10001, '请输入当前密码')
  if (currentPassword !== user.password) throw new ApiError(10001, '当前密码不正确')
  if (newPassword.length < 6 || newPassword.length > 32) {
    throw new ApiError(10001, '新密码长度需为 6-32 位')
  }
  if (newPassword === currentPassword) {
    throw new ApiError(10001, '新密码不能与当前密码相同')
  }

  user.password = newPassword
  persist()
  return null
}

function route(method, path, params, payload) {
  let m

  if (method === 'POST' && path === '/users/register') {
    const user = registerUser(payload)
    return publicUser(user)
  }

  if (method === 'POST' && path === '/users/login') {
    const username = String(payload.username || '').trim()
    const password = String(payload.password || '')
    if (!username || !password) throw new ApiError(10001, '请输入用户名和密码')
    return publicUser(loginUser(username, password))
  }

  if (method === 'POST' && path === '/users/logout') {
    logoutUser()
    return null
  }

  if (method === 'GET' && path === '/users/me') {
    return publicUser(requireLogin())
  }

  if (method === 'PUT' && path === '/users/me') {
    return updateProfile(requireLogin(), payload)
  }

  if (method === 'POST' && path === '/users/password') {
    return changePassword(requireLogin(), payload)
  }

  if (method === 'GET' && path === '/time') {
    return { serverTime: Date.now() }
  }

  if (method === 'GET' && path === '/my/applications') {
    return myApplications(requireLogin())
  }

  if (method === 'GET' && path === '/events') {
    return listEvents(params)
  }

  if ((m = path.match(/^\/events\/(\d+)\/applications$/)) && method === 'POST') {
    return applyToEvent(requireLogin(), Number(m[1]), payload)
  }

  if ((m = path.match(/^\/events\/(\d+)$/)) && method === 'GET') {
    return getEventDetail(currentUser(), Number(m[1]))
  }

  if ((m = path.match(/^\/applications\/(\d+)\/cancel$/)) && method === 'POST') {
    return cancelApplication(requireLogin(), Number(m[1]))
  }

  throw new ApiError(60007, `未实现的接口：${method} ${path}`)
}

export function handleRequest(config) {
  const method = (config.method || 'get').toUpperCase()
  const path = normalizePath(config)
  const params = config.params || {}
  const payload = parseBody(config.data)

  try {
    sweep()
    return ok(route(method, path, params, payload))
  } catch (err) {
    return fail(err)
  }
}
