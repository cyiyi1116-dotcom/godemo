import { ApiError } from '@/api/errors'

const DB_KEY = 'event-signup:mock-db:v1'
const SID_KEY = 'event-signup:mock-sid'
const HOUR = 3600 * 1000
const DAY = 24 * HOUR
const SESSION_TTL = 2 * HOUR

const EVENT_STATUS_NAME = { 0: 'DRAFT', 1: 'SIGNING', 2: 'ENDED' }
const APPLY_STATUS_NAME = { 1: 'FORMAL', 2: 'WAITLIST', 3: 'CANCELED' }

let state = null

function iso(ms) {
  return new Date(ms).toISOString()
}

function at(dayOffset, hour = 19, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hour, minute, 0, 0)
  return d.getTime()
}

function snapshotOf(event) {
  return {
    eventId: event.id,
    title: event.title,
    location: event.location,
    startTime: event.startTime,
    endTime: event.endTime,
    deadline: event.deadline,
    maxApply: event.maxApply,
    version: event.version,
  }
}

const SEED_NAMES = [
  '张伟', '王芳', '李娜', '刘洋', '赵敏', '周杰', '吴静', '郑浩', '孙悦', '徐磊',
  '马超', '朱琳', '胡斌', '郭婷', '何俊', '高远', '罗欣', '梁晨', '宋佳', '谢宇',
  '唐雪', '韩鹏', '冯媛', '董磊', '程静', '曹阳', '袁冰', '邓超', '许晴', '傅明',
]

function buildSeed() {
  const st = {
    users: [],
    sessions: {},
    events: [],
    records: [],
    nextUserId: 2,
    nextRecordId: 1001,
    nextEventId: 1,
  }

  const alice = { id: 2, username: 'alice', password: '123456', nickname: '林晓', role: 0, createdAt: iso(at(-20, 10)) }
  const bob = { id: 3, username: 'bob', password: '123456', nickname: '陈博', role: 0, createdAt: iso(at(-18, 11)) }
  st.users.push(alice, bob)

  SEED_NAMES.forEach((name, i) => {
    st.users.push({
      id: 4 + i,
      username: `student${i + 1}`,
      password: '123456',
      nickname: name,
      role: 0,
      createdAt: iso(at(-15 + (i % 5), 9)),
    })
  })
  st.nextUserId = 4 + SEED_NAMES.length

  const events = [
    {
      id: 1,
      title: '秋季招新宣讲会',
      description: '校学生会与 12 个社团联合招新，现场设咨询台与面试区。欢迎各年级同学到场了解社团方向、往期活动与招新要求。',
      location: '大学生活动中心 301',
      coverUrl: '',
      maxApply: 50,
      appliedCount: 0,
      startTime: iso(at(5, 19)),
      endTime: iso(at(5, 21)),
      deadline: iso(at(3, 23, 59)),
      status: 1,
      createdBy: 2,
      createdAt: iso(at(-6, 10)),
      updatedAt: iso(at(-1, 16)),
      version: 2,
    },
    {
      id: 2,
      title: '羽毛球友谊赛',
      description: '院系混合双打友谊赛，现场抽签分组。名额有限，满员后自动进入候补队列，有人退出按顺序补位。',
      location: '体育馆 3 号场',
      coverUrl: '',
      maxApply: 4,
      appliedCount: 0,
      startTime: iso(at(2, 9)),
      endTime: iso(at(2, 17)),
      deadline: iso(at(1, 18)),
      status: 1,
      createdBy: 2,
      createdAt: iso(at(-4, 14)),
      updatedAt: iso(at(-2, 9)),
      version: 1,
    },
    {
      id: 3,
      title: 'AI 前沿讲座：从大模型到智能体',
      description: '计算机学院特邀主讲人，围绕大模型推理、工具调用与多智能体协作展开，适合对 AI 应用开发感兴趣的同学。',
      location: '学术报告厅',
      coverUrl: '',
      maxApply: 100,
      appliedCount: 0,
      startTime: iso(at(7, 19)),
      endTime: iso(at(7, 21)),
      deadline: iso(at(6, 20)),
      status: 1,
      createdBy: 2,
      createdAt: iso(at(-3, 9)),
      updatedAt: iso(at(-3, 9)),
      version: 1,
    },
    {
      id: 4,
      title: '校园十佳歌手大赛',
      description: '一年一度的校园音乐盛会，初赛报名已结束，感谢同学们的参与。',
      location: '大礼堂',
      coverUrl: '',
      maxApply: 30,
      appliedCount: 0,
      startTime: iso(at(-1, 19)),
      endTime: iso(at(-1, 22)),
      deadline: iso(at(-3, 23, 59)),
      status: 2,
      createdBy: 2,
      createdAt: iso(at(-12, 10)),
      updatedAt: iso(at(-3, 23, 59)),
      version: 1,
    },
  ]
  st.events = events
  st.nextEventId = 5

  let ridSeq = st.nextRecordId
  const fakes = st.users.filter((u) => u.id >= 4)

  function addRecord(user, event, status, createdMs, options = {}) {
    const record = {
      id: ridSeq++,
      userId: user.id,
      eventId: event.id,
      status,
      applicantName: user.nickname,
      phone: `138${String(10000000 + ridSeq * 137).slice(-8)}`,
      remark: '',
      snapshot: options.snapshot || snapshotOf(event),
      createdAt: iso(createdMs),
      canceledAt: options.canceledMs ? iso(options.canceledMs) : null,
    }
    st.records.push(record)
    if (status === 1) event.appliedCount += 1
    return record
  }

  const [e1, e2, e3, e4] = events

  // e1：活动地点后来从「图书馆报告厅」改成了「大学生活动中心 301」，
  // 记录里保留的仍是报名瞬间的快照（version 1），用于演示快照隔离。
  const snapshotV1 = {
    eventId: e1.id,
    title: e1.title,
    location: '图书馆报告厅',
    startTime: e1.startTime,
    endTime: e1.endTime,
    deadline: e1.deadline,
    maxApply: e1.maxApply,
    version: 1,
  }
  addRecord(alice, e1, 1, at(-5, 9), { snapshot: snapshotV1 })
  for (let i = 0; i < 11; i++) {
    addRecord(fakes[i], e1, 1, at(-5, 10) + i * 60 * 1000, { snapshot: snapshotV1 })
  }

  // e2：4 个正式名额已满，bob 候补第 1，alice 候补第 2
  for (let i = 0; i < 4; i++) {
    addRecord(fakes[11 + i], e2, 1, at(-3, 10) + i * 120 * 1000)
  }
  addRecord(bob, e2, 2, at(-2, 9))
  addRecord(alice, e2, 2, at(-1, 20))

  // e3：讲座还有大量名额
  for (let i = 0; i < 9; i++) {
    addRecord(fakes[15 + i], e3, 1, at(-2, 9) + i * 60 * 1000)
  }

  // e4：已截止活动，alice 在截止前取消过报名
  for (let i = 0; i < 5; i++) {
    addRecord(fakes[24 + i], e4, 1, at(-6, 9) + i * 60 * 1000)
  }
  addRecord(alice, e4, 3, at(-6, 15), { canceledMs: at(-3, 12) })

  st.nextRecordId = ridSeq
  return st
}

export function persist() {
  if (!state) return
  localStorage.setItem(DB_KEY, JSON.stringify(state))
}

export function getDb() {
  if (state) return state
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      state = JSON.parse(raw)
      return state
    }
  } catch {
    // 本地数据损坏时直接重建演示数据
  }
  state = buildSeed()
  persist()
  return state
}

export function resetMockDb() {
  localStorage.removeItem(DB_KEY)
  localStorage.removeItem(SID_KEY)
  state = null
  getDb()
}

function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function sweep() {
  const st = getDb()
  const nowMs = Date.now()
  let changed = false
  for (const event of st.events) {
    if (event.status === 1 && Date.parse(event.deadline) <= nowMs) {
      event.status = 2
      event.updatedAt = iso(nowMs)
      changed = true
    }
  }
  if (changed) persist()
}

export function currentUser() {
  const st = getDb()
  const sid = localStorage.getItem(SID_KEY)
  if (!sid) return null
  const session = st.sessions[sid]
  if (!session || session.expiresAt < Date.now()) {
    if (session) delete st.sessions[sid]
    localStorage.removeItem(SID_KEY)
    persist()
    return null
  }
  session.expiresAt = Date.now() + SESSION_TTL
  persist()
  return st.users.find((u) => u.id === session.userId) || null
}

export function loginUser(username, password) {
  const st = getDb()
  const user = st.users.find((u) => u.username === username)
  if (!user || user.password !== password) {
    throw new ApiError(10001, '用户名或密码错误')
  }
  const sid = randomId()
  st.sessions[sid] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL }
  localStorage.setItem(SID_KEY, sid)
  persist()
  return user
}

export function logoutUser() {
  const st = getDb()
  const sid = localStorage.getItem(SID_KEY)
  if (sid) delete st.sessions[sid]
  localStorage.removeItem(SID_KEY)
  persist()
}

export function registerUser(payload) {
  const st = getDb()
  const username = String(payload.username || '').trim()
  const password = String(payload.password || '')
  const nickname = String(payload.nickname || '').trim()

  if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) {
    throw new ApiError(10001, '用户名需为 3-32 位字母、数字或下划线')
  }
  if (password.length < 6 || password.length > 32) {
    throw new ApiError(10001, '密码长度需为 6-32 位')
  }
  if (nickname.length > 32) {
    throw new ApiError(10001, '昵称最多 32 个字符')
  }
  if (st.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new ApiError(10001, '用户名已存在')
  }

  const user = {
    id: st.nextUserId++,
    username,
    password,
    nickname: nickname || username,
    role: 0,
    createdAt: iso(Date.now()),
  }
  st.users.push(user)
  persist()
  return user
}

export function publicUser(user) {
  return {
    uid: user.id,
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
    createdAt: user.createdAt,
  }
}

export function findEvent(id) {
  return getDb().events.find((e) => e.id === Number(id)) || null
}

export function remainingOf(event) {
  return Math.max(0, event.maxApply - event.appliedCount)
}

export function queuePosition(record) {
  if (record.status !== 2) return null
  return getDb().records.filter(
    (r) => r.eventId === record.eventId && r.status === 2 && r.id <= record.id,
  ).length
}

export function toEventDTO(event) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    coverUrl: event.coverUrl,
    maxApply: event.maxApply,
    appliedCount: event.appliedCount,
    remaining: remainingOf(event),
    startTime: event.startTime,
    endTime: event.endTime,
    deadline: event.deadline,
    status: event.status,
    statusName: EVENT_STATUS_NAME[event.status],
    version: event.version,
    createdBy: event.createdBy,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  }
}

export function toMyApplication(record) {
  const event = findEvent(record.eventId)
  return {
    recordId: record.id,
    eventId: record.eventId,
    status: APPLY_STATUS_NAME[record.status],
    queuePosition: queuePosition(record),
    applicantName: record.applicantName,
    phone: record.phone,
    remark: record.remark,
    createdAt: record.createdAt,
    canceledAt: record.canceledAt,
    snapshot: record.snapshot,
    eventStatus: event ? EVENT_STATUS_NAME[event.status] : null,
  }
}

export { EVENT_STATUS_NAME, APPLY_STATUS_NAME, snapshotOf }
