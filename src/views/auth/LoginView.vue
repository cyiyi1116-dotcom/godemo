<template>
  <div class="auth-page">
    <div class="auth-card">
      <aside class="auth-aside">
        <div class="aside-top">
          <router-link to="/events" class="auth-brand">
            <span class="brand-mark mono">ES</span>
            <span>EventSignUp</span>
          </router-link>
          <span class="aside-kicker">校园活动报名</span>
        </div>

        <h1 class="aside-title">校园活动<br />一处报名</h1>
        <p class="aside-desc">
          浏览正在报名的活动，在线报名；名额满后进入候补，状态随时可查。
        </p>

        <ul class="aside-list">
          <li>
            <strong>活动一目了然</strong>
            <span>剩余名额、报名截止与活动状态，在列表里就能看清。</span>
          </li>
          <li>
            <strong>报名即时确认</strong>
            <span>名额已满自动进入候补队列，当前排位实时可见。</span>
          </li>
          <li>
            <strong>记录清晰可查</strong>
            <span>提交过的报名信息与状态，都集中在「我的报名」。</span>
          </li>
        </ul>

        <div class="aside-date">
          <span class="aside-date-num mono">{{ todayLabel }}</span>
          <span class="aside-date-meta">{{ todayWeek }} · 今天</span>
        </div>
      </aside>

      <section class="auth-main">
        <div class="form-head">
          <h2>{{ activeTab === 'login' ? '登录' : '注册' }}</h2>
          <p>{{ activeTab === 'login' ? '登录后即可报名活动、查看候补排位。' : '创建账号后即可报名活动、查看候补排位。' }}</p>
        </div>

        <div class="auth-tabs">
          <button type="button" :class="{ on: activeTab === 'login' }" @click="switchTab('login')">登录</button>
          <button type="button" :class="{ on: activeTab === 'register' }" @click="switchTab('register')">注册</button>
        </div>

        <el-form
          v-if="activeTab === 'login'"
          ref="loginRef"
          :model="loginForm"
          :rules="loginRules"
          label-position="top"
          size="large"
          class="auth-form"
          @submit.prevent="submitLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="loginForm.username" placeholder="请输入用户名" :prefix-icon="User" autocomplete="username" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              show-password
              placeholder="请输入密码"
              :prefix-icon="Lock"
              autocomplete="current-password"
              @keyup.enter="submitLogin"
            />
          </el-form-item>
          <el-button type="primary" class="submit-btn" :loading="submitting" @click="submitLogin">
            登录
          </el-button>
        </el-form>

        <el-form
          v-else
          ref="registerRef"
          :model="registerForm"
          :rules="registerRules"
          label-position="top"
          size="large"
          class="auth-form"
          @submit.prevent="submitRegister"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="registerForm.username" placeholder="3-32 位字母、数字或下划线" :prefix-icon="User" />
          </el-form-item>
          <el-form-item label="昵称" prop="nickname">
            <el-input v-model="registerForm.nickname" placeholder="展示在报名信息里，可留空" :prefix-icon="User" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="registerForm.password" type="password" show-password placeholder="6-32 位密码" :prefix-icon="Lock" />
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="registerForm.confirmPassword"
              type="password"
              show-password
              placeholder="再次输入密码"
              :prefix-icon="Key"
              @keyup.enter="submitRegister"
            />
          </el-form-item>
          <el-button type="primary" class="submit-btn" :loading="submitting" @click="submitRegister">
            注册并登录
          </el-button>
        </el-form>

        <router-link to="/events" class="back-link">
          <el-icon><Back /></el-icon>
          返回活动广场
        </router-link>

        <div v-if="mockMode" class="demo-box">
          <div class="demo-title">体验账号</div>
          <button
            v-for="account in demoAccounts"
            :key="account.username"
            type="button"
            class="demo-row"
            @click="fillDemo(account)"
          >
            <span class="demo-name mono">{{ account.username }}</span>
            <span class="demo-pass mono">{{ account.password }}</span>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Back, Key, Lock, User } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { errorText } from '@/constants/status'
import { formatMonthDay, formatWeekday } from '@/utils/format'

const store = useUserStore()
const router = useRouter()
const route = useRoute()

const mockMode = import.meta.env.VITE_USE_MOCK === 'true'
const activeTab = ref(route.query.tab === 'register' ? 'register' : 'login')
const submitting = ref(false)
const loginRef = ref()
const registerRef = ref()

const todayLabel = formatMonthDay(new Date())
const todayWeek = formatWeekday(new Date())

const loginForm = reactive({ username: '', password: '' })
const registerForm = reactive({ username: '', nickname: '', password: '', confirmPassword: '' })

const demoAccounts = [
  { username: 'alice', password: '123456' },
  { username: 'bob', password: '123456' },
]

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const registerRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_]{3,32}$/, message: '3-32 位字母、数字或下划线', trigger: 'blur' },
  ],
  nickname: [{ max: 32, message: '昵称最多 32 个字符', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度需为 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== registerForm.password) callback(new Error('两次输入的密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

function fillDemo(account) {
  loginForm.username = account.username
  loginForm.password = account.password
  activeTab.value = 'login'
}

function switchTab(tab) {
  activeTab.value = tab
  const query = { ...route.query }
  if (tab === 'register') query.tab = 'register'
  else delete query.tab
  router.replace({ query })
}

function targetPath() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  if (redirect && redirect !== '/login') return redirect
  return '/events'
}

async function submitLogin() {
  if (submitting.value) return
  try {
    await loginRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    await store.login({ username: loginForm.username.trim(), password: loginForm.password })
    ElMessage.success('登录成功')
    router.replace(targetPath())
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    submitting.value = false
  }
}

async function submitRegister() {
  if (submitting.value) return
  try {
    await registerRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    await store.register({
      username: registerForm.username.trim(),
      nickname: registerForm.nickname.trim(),
      password: registerForm.password,
    })
    await store.login({ username: registerForm.username.trim(), password: registerForm.password })
    ElMessage.success('注册成功，已自动登录')
    router.replace(targetPath())
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px 24px;
  background: transparent;
}

.auth-card {
  width: min(1000px, 100%);
  min-height: 600px;
  display: grid;
  grid-template-columns: 0.92fr 1fr;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  overflow: hidden;
  box-shadow: var(--shadow-float);
}

.auth-aside {
  padding: 28px;
  background: var(--cobalt);
  color: var(--paper);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.aside-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 600;
  color: var(--paper);
}

.brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  font-size: 11px;
  font-weight: 600;
  display: grid;
  place-items: center;
}

.aside-kicker {
  font-size: 12px;
  color: rgba(244, 247, 251, 0.6);
}

.aside-title {
  margin: 8px 0 0;
  font-size: 38px;
  line-height: 1.18;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--paper);
}

.aside-desc {
  margin: 0;
  max-width: 320px;
  font-size: 13px;
  line-height: 1.75;
  color: rgba(244, 247, 251, 0.66);
}

.aside-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.aside-list li {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 0;
  border-top: 1px solid rgba(244, 247, 251, 0.14);
}

.aside-list li:last-child {
  border-bottom: 1px solid rgba(244, 247, 251, 0.14);
}

.aside-list strong {
  font-size: 13px;
  font-weight: 500;
  color: var(--paper);
}

.aside-list span {
  font-size: 12px;
  line-height: 1.55;
  color: rgba(244, 247, 251, 0.55);
}

.aside-date {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

.aside-date-num {
  font-size: 30px;
  line-height: 1;
  color: var(--ink);
  letter-spacing: -0.02em;
  background: var(--sun);
  padding: 4px 10px;
  border-radius: 4px;
}

.aside-date-meta {
  font-size: 12px;
  color: rgba(244, 247, 251, 0.6);
}

.demo-box {
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.demo-title {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 4px;
}

.demo-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--dur-fast) var(--ease);
}

.demo-row:hover {
  background: var(--raised);
}

.demo-name {
  font-size: 12px;
}

.demo-pass {
  margin-left: auto;
  font-size: 12px;
  color: var(--muted);
}

.auth-main {
  padding: 40px 48px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: var(--surface);
}

.form-head h2 {
  margin: 0;
  font-size: 28px;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.form-head p {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--ink-2);
}

.auth-tabs {
  display: flex;
  gap: 24px;
  margin: 24px 0 20px;
  border-bottom: 1px solid var(--line);
}

.auth-tabs button {
  position: relative;
  border: 0;
  background: transparent;
  padding: 0 0 10px;
  font-size: 14px;
  color: var(--ink-2);
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease);
}

.auth-tabs button::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: transparent;
}

.auth-tabs button.on {
  color: var(--ink);
  font-weight: 500;
}

.auth-tabs button.on::after {
  background: var(--accent);
}

.auth-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.auth-form :deep(.el-input__wrapper) {
  padding: 4px 12px;
}

.submit-btn {
  width: 100%;
  margin-top: 8px;
  height: 44px;
  font-size: 15px;
}

.back-link {
  margin-top: 24px;
  align-self: center;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  color: var(--muted);
  transition: color var(--dur-fast) var(--ease);
}

.back-link:hover {
  color: var(--ink);
}

@media (max-width: 900px) {
  .auth-card {
    grid-template-columns: 1fr;
    min-height: 0;
  }

  .auth-aside {
    padding: 24px;
    gap: 16px;
  }

  .aside-title {
    font-size: 28px;
  }

  .aside-desc,
  .aside-list,
  .aside-date,
  .aside-kicker {
    display: none;
  }

  .demo-box {
    margin-top: 0;
  }

  .auth-main {
    padding: 32px 24px 40px;
  }
}
</style>
