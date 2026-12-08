<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-inner">
        <router-link to="/events" class="brand">
          <span class="brand-mark mono">ES</span>
          <span class="brand-text">EventSignUp</span>
        </router-link>

        <nav class="nav">
          <router-link to="/events" class="nav-link">活动广场</router-link>
          <router-link v-if="store.isLoggedIn" to="/my/applications" class="nav-link">
            我的报名
          </router-link>
          <router-link v-if="store.isLoggedIn" to="/profile" class="nav-link">
            个人中心
          </router-link>
        </nav>

        <div class="header-right">
          <template v-if="store.isLoggedIn">
            <el-dropdown trigger="click" @command="onCommand">
              <span class="user-chip">
                <span class="avatar">{{ initial }}</span>
                <span class="user-name">{{ store.user.nickname || store.user.username }}</span>
                <el-icon class="chev"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item disabled>{{ store.user.username }}</el-dropdown-item>
                  <el-dropdown-item v-if="mockMode" command="reset" divided>重置体验数据</el-dropdown-item>
                  <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>

          <template v-else>
            <el-button text @click="goLogin">登录</el-button>
            <el-button type="primary" @click="goRegister">注册</el-button>
          </template>
        </div>
      </div>
    </header>

    <main class="app-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <footer class="app-footer">EventSignUp · 校园活动报名平台</footer>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { resetMockDb } from '@/mock'

const store = useUserStore()
const router = useRouter()
const route = useRoute()

const mockMode = import.meta.env.VITE_USE_MOCK === 'true'
const initial = computed(() => (store.user?.nickname || store.user?.username || '?').trim().slice(0, 1))

function goLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}

function goRegister() {
  router.push({ path: '/login', query: { tab: 'register', redirect: route.fullPath } })
}

async function onCommand(command) {
  if (command === 'logout') {
    await store.logout()
    ElMessage.success('已退出登录')
    router.push('/events')
    return
  }

  if (command === 'reset') {
    try {
      await ElMessageBox.confirm('将清空本地体验数据并恢复初始内容，是否继续？', '重置体验数据', {
        confirmButtonText: '重置',
        cancelButtonText: '取消',
        type: 'warning',
      })
      resetMockDb()
      window.location.reload()
    } catch {
      // 用户取消
    }
  }
}
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: #e9edf3;
  border-bottom: 1px solid var(--line);
}

.header-inner {
  width: min(1200px, calc(100% - 48px));
  margin: 0 auto;
  height: 64px;
  display: flex;
  align-items: center;
  gap: 40px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}

.brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--accent);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  display: grid;
  place-items: center;
}

.brand-text {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ink);
}

.nav {
  display: flex;
  align-items: stretch;
  gap: 28px;
  flex: 1;
  height: 100%;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  color: var(--ink-2);
  transition: color var(--dur-fast) var(--ease);
}

.nav-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: transparent;
}

.nav-link:hover {
  color: var(--ink);
}

.nav-link.router-link-active {
  color: var(--ink);
  font-weight: 500;
}

.nav-link.router-link-active::after {
  background: var(--accent);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px 4px 4px;
  border-radius: 8px;
  cursor: pointer;
  outline: none;
  transition: background-color var(--dur-fast) var(--ease);
}

.user-chip:hover {
  background: var(--raised);
}

.avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-ink);
  background: var(--accent-soft);
}

.user-name {
  font-size: 14px;
  color: var(--ink);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chev {
  color: var(--muted);
  font-size: 12px;
}

.app-main {
  flex: 1;
}

.app-footer {
  border-top: 1px solid var(--line);
  padding: 20px 24px 24px;
  text-align: center;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 860px) {
  .header-inner {
    width: calc(100% - 32px);
    gap: 20px;
  }

  .brand-text {
    display: none;
  }

  .nav {
    gap: 20px;
  }

  .user-name {
    display: none;
  }
}

@media (max-width: 420px) {
  .nav {
    gap: 14px;
  }

  .nav-link {
    font-size: 13px;
  }
}
</style>
