import http from './http'

export const userApi = {
  register: (payload) => http.post('/users/register', payload),
  login: (payload) => http.post('/users/login', payload),
  logout: () => http.post('/users/logout'),
  // 会话模式下刷新页面需要知道“我是谁”，文档接口清单未列出，需后端补充
  me: () => http.get('/users/me'),
  updateProfile: (payload) => http.put('/users/me', payload),
  changePassword: (payload) => http.post('/users/password', payload),
}

export const timeApi = {
  now: () => http.get('/time'),
}

export const eventApi = {
  list: (params) => http.get('/events', { params }),
  detail: (id) => http.get(`/events/${id}`),
}

export const applicationApi = {
  apply: (eventId, payload) => http.post(`/events/${eventId}/applications`, payload),
  mine: () => http.get('/my/applications'),
  cancel: (recordId) => http.post(`/applications/${recordId}/cancel`),
}
