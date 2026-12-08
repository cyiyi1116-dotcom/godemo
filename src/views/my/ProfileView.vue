<template>
  <div class="page profile-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">个人中心</h1>
        <p class="page-subtitle">管理账号昵称与登录密码；昵称会用于之后报名表单的默认姓名。</p>
      </div>
    </div>

    <div class="profile-grid">
      <aside class="profile-card panel">
        <div class="profile-top">
          <span class="profile-avatar">{{ initial }}</span>
          <div class="profile-id">
            <h2>{{ user.nickname || user.username }}</h2>
            <span class="profile-username mono">@{{ user.username }}</span>
          </div>
        </div>

        <div class="profile-rows">
          <div class="profile-row">
            <span>加入时间</span>
            <strong class="mono">{{ formatDateOnly(user.createdAt) }}</strong>
          </div>
          <div class="profile-row">
            <span>账号状态</span>
            <strong>正常</strong>
          </div>
          <div class="profile-row">
            <span>报名记录</span>
            <strong class="mono">{{ counts.total }} 条</strong>
          </div>
        </div>

        <div class="profile-stats">
          <div>
            <span>正式</span>
            <strong class="mono">{{ counts.formal }}</strong>
          </div>
          <div>
            <span>候补</span>
            <strong class="mono">{{ counts.waitlist }}</strong>
          </div>
          <div>
            <span>已取消</span>
            <strong class="mono">{{ counts.canceled }}</strong>
          </div>
        </div>

        <router-link to="/my/applications" class="profile-link">
          查看我的报名
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </aside>

      <div class="profile-forms">
        <section class="panel form-card">
          <div class="card-head">
            <h3>基本信息</h3>
            <p>用户名是登录凭证，不可修改；昵称会展示在报名信息里。</p>
          </div>

          <el-form
            ref="profileRef"
            :model="profileForm"
            :rules="profileRules"
            label-position="top"
            class="profile-form"
          >
            <el-form-item label="用户名">
              <el-input :model-value="user.username" disabled />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="profileForm.nickname" maxlength="32" show-word-limit placeholder="请输入昵称" />
            </el-form-item>
            <el-button type="primary" :loading="savingProfile" @click="saveProfile">保存修改</el-button>
          </el-form>
        </section>

        <section class="panel form-card">
          <div class="card-head">
            <h3>修改密码</h3>
            <p>修改成功后当前登录保持有效，下次登录请使用新密码。</p>
          </div>

          <el-form
            ref="passwordRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-position="top"
            class="profile-form"
          >
            <el-form-item label="当前密码" prop="currentPassword">
              <el-input
                v-model="passwordForm.currentPassword"
                type="password"
                show-password
                placeholder="请输入当前密码"
                autocomplete="current-password"
              />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input
                v-model="passwordForm.newPassword"
                type="password"
                show-password
                placeholder="6-32 位新密码"
                autocomplete="new-password"
              />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input
                v-model="passwordForm.confirmPassword"
                type="password"
                show-password
                placeholder="再次输入新密码"
                autocomplete="new-password"
              />
            </el-form-item>
            <el-button type="primary" :loading="savingPassword" @click="savePassword">更新密码</el-button>
          </el-form>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { applicationApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { errorText } from '@/constants/status'
import { formatDateOnly } from '@/utils/format'

const store = useUserStore()
const user = computed(() => store.user || {})
const initial = computed(() => (user.value.nickname || user.value.username || '?').trim().slice(0, 1))

const counts = reactive({ total: 0, formal: 0, waitlist: 0, canceled: 0 })

const profileRef = ref()
const savingProfile = ref(false)
const profileForm = reactive({ nickname: store.user?.nickname || '' })

const profileRules = {
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { max: 32, message: '昵称最多 32 个字符', trigger: 'blur' },
  ],
}

const passwordRef = ref()
const savingPassword = ref(false)
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })

const passwordRules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '新密码长度需为 6-32 位', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value === passwordForm.currentPassword) callback(new Error('新密码不能与当前密码相同'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) callback(new Error('两次输入的新密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

async function loadCounts() {
  try {
    const data = await applicationApi.mine()
    const list = data.list || []
    counts.total = list.length
    counts.formal = list.filter((item) => item.status === 'FORMAL').length
    counts.waitlist = list.filter((item) => item.status === 'WAITLIST').length
    counts.canceled = list.filter((item) => item.status === 'CANCELED').length
  } catch {
    // 统计失败不影响页面主体
  }
}

async function saveProfile() {
  if (savingProfile.value) return
  try {
    await profileRef.value.validate()
  } catch {
    return
  }

  savingProfile.value = true
  try {
    const updated = await store.updateProfile({ nickname: profileForm.nickname.trim() })
    profileForm.nickname = updated.nickname
    ElMessage.success('昵称已更新')
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    savingProfile.value = false
  }
}

async function savePassword() {
  if (savingPassword.value) return
  try {
    await passwordRef.value.validate()
  } catch {
    return
  }

  savingPassword.value = true
  try {
    await store.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    })
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordRef.value?.clearValidate()
    ElMessage.success('密码已更新')
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    savingPassword.value = false
  }
}

onMounted(() => {
  if (!profileForm.nickname) profileForm.nickname = store.user?.nickname || ''
  loadCounts()
})
</script>

<style scoped>
.profile-page {
  padding-top: 40px;
}

.profile-grid {
  display: grid;
  grid-template-columns: minmax(280px, 320px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.profile-card {
  padding: 24px;
}

.profile-top {
  display: flex;
  align-items: center;
  gap: 14px;
}

.profile-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  flex: none;
  display: grid;
  place-items: center;
  font-size: 24px;
  font-weight: 500;
  color: var(--accent-ink);
  background: var(--accent-soft);
}

.profile-id {
  min-width: 0;
}

.profile-id h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-username {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

.profile-rows {
  margin-top: 22px;
  padding-top: 6px;
  border-top: 1px solid var(--line);
}

.profile-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.profile-row:last-child {
  border-bottom: 0;
}

.profile-row span {
  font-size: 12px;
  color: var(--muted);
}

.profile-row strong {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-top: 16px;
  padding: 14px 10px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 8px;
}

.profile-stats div {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.profile-stats span {
  font-size: 11px;
  color: var(--muted);
}

.profile-stats strong {
  font-size: 20px;
  line-height: 1;
  font-weight: 500;
  color: var(--ink);
}

.profile-stats div:nth-child(1) strong {
  color: var(--success);
}

.profile-stats div:nth-child(2) strong {
  color: var(--amber);
}

.profile-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 18px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--accent);
}

.profile-link .el-icon {
  font-size: 12px;
}

.profile-forms {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-card {
  padding: 24px;
}

.card-head {
  margin-bottom: 20px;
}

.card-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
}

.card-head p {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.profile-form {
  max-width: 440px;
}

.profile-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

@media (max-width: 900px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .profile-page {
    padding-top: 28px;
  }

  .profile-card,
  .form-card {
    padding: 20px;
  }
}
</style>
