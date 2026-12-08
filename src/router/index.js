import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    children: [
      { path: '', redirect: '/events' },
      {
        path: 'events',
        name: 'events',
        component: () => import('@/views/events/EventListView.vue'),
        meta: { title: '活动广场' },
      },
      {
        path: 'events/:id',
        name: 'event-detail',
        component: () => import('@/views/events/EventDetailView.vue'),
        meta: { title: '活动详情' },
      },
      {
        path: 'my/applications',
        name: 'my-applications',
        component: () => import('@/views/my/MyApplicationsView.vue'),
        meta: { title: '我的报名', requiresAuth: true },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/views/my/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/events' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const store = useUserStore()
  if (!store.initialized) await store.bootstrap()

  if (to.meta.requiresAuth && !store.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (to.path === '/login' && store.isLoggedIn) {
    return { path: '/events' }
  }

  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · EventSignUp` : 'EventSignUp · 校园活动报名'
})

export default router
