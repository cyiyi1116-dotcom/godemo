import dayjs from 'dayjs'

export function formatDateTime(value) {
  if (!value) return '—'
  const d = dayjs(value)
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm') : '—'
}

export function formatDate(value) {
  if (!value) return '—'
  const d = dayjs(value)
  return d.isValid() ? d.format('MM-DD') : '—'
}

export function formatDateOnly(value) {
  if (!value) return '—'
  const d = dayjs(value)
  return d.isValid() ? d.format('YYYY-MM-DD') : '—'
}

export function formatTimeRange(start, end) {
  if (!start || !end) return '—'
  const s = dayjs(start)
  const e = dayjs(end)
  if (!s.isValid() || !e.isValid()) return '—'
  return `${s.format('MM-DD HH:mm')} - ${e.format('HH:mm')}`
}

export function pad2(n) {
  return String(n).padStart(2, '0')
}

/**
 * 倒计时只用于展示，业务判断一律以后端结果为准
 */
export function formatCountdown(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00:00'
  const total = Math.floor(ms / 1000)
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (days > 0) return `${days} 天 ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
}

export function coverInitial(title) {
  return (title || '活').trim().slice(0, 1)
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function formatMonthDay(value) {
  const d = dayjs(value)
  return d.isValid() ? d.format('MM.DD') : '--.--'
}

export function formatWeekday(value) {
  const d = dayjs(value)
  return d.isValid() ? WEEKDAYS[d.day()] : ''
}

export function formatWeekdayTime(value) {
  const d = dayjs(value)
  if (!d.isValid()) return '—'
  return `${WEEKDAYS[d.day()]} ${d.format('HH:mm')}`
}
