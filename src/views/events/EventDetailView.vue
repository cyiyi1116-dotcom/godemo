<template>
  <div class="page detail-page">
    <div class="back-row">
      <el-button link class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回活动列表
      </el-button>
    </div>

    <div v-if="notFound" class="state-panel panel">
      <h2>活动不存在</h2>
      <p>活动可能已下架，或链接有误。</p>
      <el-button type="primary" @click="goBack">去活动广场</el-button>
    </div>

    <div v-else-if="event" class="detail-grid">
      <section class="main panel">
        <div class="poster" :class="[`poster-${posterTone(event.id)}`, { 'has-image': event.coverUrl }]">
          <img v-if="event.coverUrl" :src="event.coverUrl" :alt="event.title" class="poster-img" />

          <div class="poster-top">
            <span class="poster-status">{{ statusMeta.label }}</span>
            <span class="poster-remain mono">
              {{ event.status === 1 ? (event.remaining > 0 ? `余 ${event.remaining}` : '已满') : `共 ${event.maxApply} 人` }}
            </span>
          </div>

          <div class="poster-date">
            <span class="poster-md mono">{{ formatMonthDay(event.startTime) }}</span>
            <span class="poster-when">{{ formatWeekdayTime(event.startTime) }} 开始</span>
          </div>
        </div>

        <div class="detail-body">
          <h1 class="detail-title">{{ event.title }}</h1>

          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-label"><el-icon><Calendar /></el-icon>活动时间</span>
              <span class="meta-value">{{ formatDateTime(event.startTime) }} 至 {{ formatDateTime(event.endTime) }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label"><el-icon><Location /></el-icon>活动地点</span>
              <span class="meta-value">{{ event.location }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label"><el-icon><AlarmClock /></el-icon>报名截止</span>
              <span class="meta-value">{{ formatDateTime(event.deadline) }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label"><el-icon><User /></el-icon>报名情况</span>
              <span class="meta-value">已报名 {{ event.appliedCount }} 人</span>
            </div>
          </div>

          <div class="section">
            <h3>活动介绍</h3>
            <p class="description">{{ event.description || '暂无活动介绍。' }}</p>
          </div>

          <div class="note">
            <el-icon><InfoFilled /></el-icon>
            <span>报名时会留存当时的活动信息，之后活动内容调整不会影响你的报名记录。</span>
          </div>
        </div>
      </section>

      <aside class="side">
        <div class="signup-card panel">
          <div class="signup-head">
            <span class="side-label">报名</span>
            <span class="status-dot" :class="statusTone">{{ statusMeta.label }}</span>
          </div>

          <div class="quota">
            <div class="quota-num">
              <strong class="mono">{{ event.remaining }}</strong>
              <span>个剩余名额 / 共 {{ event.maxApply }} 个</span>
            </div>
            <div class="quota-bar">
              <span :class="{ full: usedPercent >= 100 }" :style="{ width: `${usedPercent}%` }" />
            </div>
            <div class="quota-foot">
              <span>已报名 {{ event.appliedCount }} 人</span>
              <span v-if="event.remaining === 0 && event.status === 1" class="waitlist-hint">可选候补</span>
            </div>
          </div>

          <div class="countdown">
            <span class="countdown-label">距报名截止</span>
            <strong class="countdown-value mono" :class="{ over: isExpired }">
              {{ isExpired ? '已截止' : formatCountdown(deadlineMs - now) }}
            </strong>
          </div>

          <div v-if="myStatus === 'FORMAL'" class="state-note is-formal">
            <strong>你已正式报名</strong>
            <span>当前占用 1 个名额，活动共 {{ event.maxApply }} 个名额。</span>
          </div>
          <div v-else-if="myStatus === 'WAITLIST'" class="state-note is-waitlist">
            <strong>你正在候补队列中</strong>
            <span>当前第 {{ my.queuePosition }} 位。正式报名者取消后，系统按顺序自动补位。</span>
          </div>
          <div v-else-if="myStatus === 'CANCELED'" class="state-note is-canceled">
            <strong>你已取消报名</strong>
            <span>取消后的记录会保留在「我的报名」中，但不可重新报名。</span>
          </div>

          <el-button
            class="action-btn"
            :type="action.type"
            :plain="action.plain"
            :disabled="action.disabled"
            :loading="applying || canceling"
            size="large"
            @click="onAction"
          >
            {{ action.label }}
          </el-button>

          <p class="action-hint">{{ action.hint }}</p>

          <div class="facts">
            <div>
              <span>报名进度</span>
              <strong class="mono">{{ event.appliedCount }} / {{ event.maxApply }}</strong>
            </div>
            <div>
              <span>活动状态</span>
              <strong>{{ statusMeta.label }}</strong>
            </div>
          </div>
        </div>

        <div class="rules-card">
          <strong>报名须知</strong>
          <ul>
            <li>名额先到先得，是否报名成功以提交结果为准。</li>
            <li>名额满后报名自动进入候补队列，按报名先后排序。</li>
            <li>正式报名者取消时，候补第一位自动补位，名额不浪费。</li>
            <li>报名截止后不可报名，也不可取消。</li>
          </ul>
        </div>
      </aside>
    </div>

    <div v-else class="skeleton panel">
      <el-skeleton :rows="8" animated />
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="填写报名信息"
      width="440px"
      :close-on-click-modal="false"
    >
      <div v-if="event" class="dialog-summary">
        <strong>{{ event.title }}</strong>
        <span>{{ formatDateTime(event.startTime) }} · {{ event.location }}</span>
        <span v-if="event.remaining === 0" class="dialog-waitlist">当前名额已满，提交后将进入候补</span>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="姓名" prop="applicantName">
          <el-input v-model="form.applicantName" maxlength="64" placeholder="用于现场核对身份" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" maxlength="11" placeholder="11 位手机号" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            placeholder="选填，如社团方向、特殊需求"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="applying" @click="submitApply">提交报名</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { applicationApi, eventApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { useServerTime } from '@/composables/useServerTime'
import { errorText, EVENT_STATUS } from '@/constants/status'
import {
  formatCountdown,
  formatDateTime,
  formatMonthDay,
  formatWeekdayTime,
} from '@/utils/format'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const { now, sync } = useServerTime()

const event = ref(null)
const loading = ref(true)
const notFound = ref(false)
const applying = ref(false)
const canceling = ref(false)
const dialogVisible = ref(false)
const formRef = ref()

const form = reactive({ applicantName: '', phone: '', remark: '' })

const rules = {
  applicantName: [
    { required: true, message: '请填写报名姓名', trigger: 'blur' },
    { max: 64, message: '姓名最多 64 个字符', trigger: 'blur' },
  ],
  phone: [
    { required: true, message: '请填写手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  remark: [{ max: 255, message: '备注最多 255 个字符', trigger: 'blur' }],
}

const my = computed(() => event.value?.myApplication || null)
const myStatus = computed(() => my.value?.status || null)
const statusMeta = computed(() => EVENT_STATUS[event.value?.status] || EVENT_STATUS[0])
const statusTone = computed(() => {
  if (event.value?.status === 1) return 'is-signing'
  if (event.value?.status === 2) return 'is-ended'
  return 'is-draft'
})
const deadlineMs = computed(() => (event.value ? Date.parse(event.value.deadline) : 0))
const isExpired = computed(() => {
  if (!event.value) return true
  return event.value.status === 2 || now.value >= deadlineMs.value
})
const usedPercent = computed(() => {
  if (!event.value || !event.value.maxApply) return 0
  return Math.min(100, Math.round((event.value.appliedCount / event.value.maxApply) * 100))
})
const canCancel = computed(
  () => my.value && my.value.status !== 'CANCELED' && event.value?.status === 1 && !isExpired.value,
)

const action = computed(() => {
  if (!event.value) return { label: '', disabled: true }

  if (myStatus.value === 'CANCELED') {
    return { label: '已取消报名', type: 'info', disabled: true, hint: '取消后的报名记录不可恢复，也不能重新报名。' }
  }

  if (myStatus.value === 'FORMAL') {
    if (canCancel.value) {
      return {
        label: '取消报名',
        type: 'danger',
        plain: true,
        action: 'cancel',
        hint: '取消后名额将释放给候补队列，且不可重新报名。',
      }
    }
    return { label: '报名已截止', disabled: true, hint: '报名截止后不可取消，你的正式报名仍然有效。' }
  }

  if (myStatus.value === 'WAITLIST') {
    if (canCancel.value) {
      return {
        label: `取消候补（第 ${my.value.queuePosition} 位）`,
        type: 'danger',
        plain: true,
        action: 'cancel',
        hint: '取消候补不会影响正式名额，只是放弃本次排队。',
      }
    }
    return { label: '报名已截止', disabled: true, hint: '报名截止后候补队列同步锁定。' }
  }

  if (event.value.status === 0) {
    return { label: '活动未开始', disabled: true, hint: '活动尚未发布，暂不能报名。' }
  }

  if (isExpired.value) {
    return { label: '报名已截止', disabled: true, hint: '该活动已停止报名，可查看详情或等待下一次活动。' }
  }

  if (!store.isLoggedIn) {
    return {
      label: '登录后报名',
      type: 'primary',
      action: 'login',
      hint: '报名需要登录，登录后自动回到本页。',
    }
  }

  if (event.value.remaining > 0) {
    return {
      label: '立即报名',
      type: 'primary',
      action: 'apply',
      hint: `当前剩余 ${event.value.remaining} 个名额，先到先得。`,
    }
  }

  return {
    label: '加入候补',
    type: 'warning',
    action: 'apply',
    hint: '名额已满，提交后进入候补队列，有人退出将按顺序补位。',
  }
})

function posterTone(id) {
  return ['cobalt', 'tangerine', 'teal'][id % 3]
}

async function load() {
  loading.value = true
  try {
    const data = await eventApi.detail(route.params.id)
    // 兼容尚未返回 myApplication 的后端：回落到「我的报名」列表里匹配本条活动
    if (
      store.isLoggedIn &&
      data &&
      !Object.prototype.hasOwnProperty.call(data, 'myApplication')
    ) {
      try {
        const mine = await applicationApi.mine()
        const found = (mine.list || []).find((item) => item.eventId === Number(route.params.id))
        data.myApplication = found
          ? {
              recordId: found.recordId,
              status: found.status,
              queuePosition: found.queuePosition,
              applicantName: found.applicantName,
              phone: found.phone,
              remark: found.remark,
              createdAt: found.createdAt,
              canceledAt: found.canceledAt,
              snapshot: found.snapshot,
            }
          : null
      } catch {
        data.myApplication = null
      }
    }

    event.value = data
    sync(data.serverTime)
    notFound.value = false
  } catch (err) {
    if (err.code === 60001) notFound.value = true
    else ElMessage.error(errorText(err))
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push({ name: 'events' })
}

function onAction() {
  if (action.value.disabled) return
  if (action.value.action === 'login') {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  if (action.value.action === 'cancel') {
    cancelApplication()
    return
  }
  openDialog()
}

function openDialog() {
  if (!form.applicantName) form.applicantName = store.user?.nickname || store.user?.username || ''
  dialogVisible.value = true
}

async function submitApply() {
  if (applying.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  applying.value = true
  try {
    const data = await applicationApi.apply(event.value.id, {
      applicantName: form.applicantName.trim(),
      phone: form.phone.trim(),
      remark: form.remark.trim(),
    })

    if (data.duplicated) {
      ElMessage.info('你已经报名过该活动，无需重复提交')
    } else if (data.status === 'WAITLIST') {
      ElMessage.success(`名额已满，已加入候补队列，当前第 ${data.queuePosition} 位`)
    } else {
      ElMessage.success(`报名成功，剩余 ${data.remaining} 个名额`)
    }

    dialogVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(errorText(err))
    if (err.code === 60003) await load()
  } finally {
    applying.value = false
  }
}

async function cancelApplication() {
  if (canceling.value) return
  try {
    await ElMessageBox.confirm(
      '取消后名额会释放给候补队列，且不可重新报名。确定取消吗？',
      '取消报名',
      { type: 'warning', confirmButtonText: '确认取消', cancelButtonText: '再想想' },
    )
  } catch {
    return
  }

  canceling.value = true
  try {
    const data = await applicationApi.cancel(my.value.recordId)
    if (data.promoted) {
      ElMessage.success('已取消报名，候补第一位已自动补位')
    } else {
      ElMessage.success('已取消报名')
    }
    await load()
  } catch (err) {
    ElMessage.error(errorText(err))
    if (err.code === 60003 || err.code === 60005) await load()
  } finally {
    canceling.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.detail-page {
  padding-top: 24px;
}

.back-row {
  margin-bottom: 16px;
}

.back-btn {
  color: var(--ink-2);
  font-size: 13px;
}

.state-panel {
  padding: 48px;
  text-align: center;
}

.state-panel h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
}

.state-panel p {
  margin: 10px 0 24px;
  color: var(--ink-2);
  font-size: 13.5px;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(300px, 0.8fr);
  gap: 24px;
  align-items: start;
}

.main {
  overflow: hidden;
}

.poster {
  position: relative;
  height: 208px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: var(--paper);
  overflow: hidden;
}

.poster-cobalt {
  background: var(--cobalt);
}

.poster-tangerine {
  background: var(--accent);
}

.poster-teal {
  background: var(--teal);
}

.poster-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.poster-top {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.poster-status {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--paper);
  color: var(--ink);
  font-size: 11px;
}

.poster-remain {
  font-size: 12px;
  color: rgba(244, 247, 251, 0.72);
}

.poster-date {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-self: flex-start;
}

.poster-md {
  font-size: 48px;
  line-height: 1;
  letter-spacing: -0.03em;
}

.poster-when {
  font-size: 12px;
  color: rgba(244, 247, 251, 0.66);
}

.poster.has-image .poster-status,
.poster.has-image .poster-remain,
.poster.has-image .poster-date {
  background: var(--paper);
  color: var(--ink);
  border-radius: 4px;
  padding: 4px 8px;
}

.poster.has-image .poster-date {
  padding: 10px 12px;
}

.poster.has-image .poster-when {
  color: var(--ink-2);
}

.detail-body {
  padding: 28px 32px 32px;
}

.detail-title {
  margin: 0 0 24px;
  font-size: 30px;
  line-height: 1.35;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px 24px;
  padding: 18px 20px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 10px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.meta-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
}

.meta-value {
  font-size: 13.5px;
  color: var(--ink);
  font-weight: 400;
  line-height: 1.5;
}

.section {
  margin-top: 28px;
}

.section h3 {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 500;
}

.description {
  margin: 0;
  font-size: 14px;
  line-height: 1.9;
  color: var(--ink-2);
  white-space: pre-wrap;
}

.note {
  display: flex;
  gap: 8px;
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.note .el-icon {
  flex: none;
  margin-top: 2px;
  font-size: 14px;
}

.side {
  position: sticky;
  top: 88px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.signup-card {
  padding: 20px;
}

.signup-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.side-label {
  font-size: 12px;
  color: var(--muted);
}

.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--ink-2);
}

.status-dot::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
}

.status-dot.is-signing::before {
  background: var(--success);
}

.status-dot.is-ended::before {
  background: var(--muted);
}

.status-dot.is-draft::before {
  background: var(--line-strong);
}

.quota {
  margin-top: 18px;
}

.quota-num {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 10px;
}

.quota-num strong {
  font-size: 40px;
  line-height: 1;
  color: var(--accent);
  letter-spacing: -0.02em;
}

.quota-num span {
  font-size: 12px;
  color: var(--muted);
}

.quota-bar {
  height: 3px;
  border-radius: 2px;
  background: #e8e2d6;
  overflow: hidden;
}

.quota-bar span {
  display: block;
  height: 100%;
  background: var(--accent);
}

.quota-bar span.full {
  background: var(--amber);
}

.quota-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--muted);
}

.waitlist-hint {
  color: var(--amber);
}

.countdown {
  margin: 20px 0;
  padding: 12px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.countdown-label {
  font-size: 12px;
  color: var(--muted);
}

.countdown-value {
  font-size: 18px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--ink);
}

.countdown-value.over {
  font-size: 14px;
  font-weight: 400;
  color: var(--muted);
}

.state-note {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--paper);
}

.state-note strong {
  font-size: 12.5px;
  font-weight: 500;
}

.state-note span {
  font-size: 12px;
  line-height: 1.6;
  color: var(--ink-2);
}

.state-note.is-formal strong {
  color: var(--success);
}

.state-note.is-waitlist strong {
  color: var(--amber);
}

.state-note.is-canceled strong {
  color: var(--ink-2);
}

.action-btn {
  width: 100%;
  height: 44px;
  font-size: 15px;
}

.action-hint {
  margin: 10px 0 0;
  font-size: 11.5px;
  line-height: 1.65;
  color: var(--muted);
  text-align: center;
}

.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.facts div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.facts span {
  font-size: 11.5px;
  color: var(--muted);
}

.facts strong {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ink);
}

.rules-card {
  padding: 18px 20px;
}

.rules-card strong {
  font-size: 13px;
  font-weight: 500;
}

.rules-card ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: var(--ink-2);
  font-size: 12px;
  line-height: 1.85;
}

.skeleton {
  padding: 24px;
}

.dialog-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--paper);
  border: 1px solid var(--line);
}

.dialog-summary strong {
  font-size: 14px;
  font-weight: 500;
}

.dialog-summary span {
  font-size: 12px;
  color: var(--ink-2);
}

.dialog-waitlist {
  color: var(--amber) !important;
  margin-top: 2px;
}

@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .side {
    position: static;
  }
}

@media (max-width: 640px) {
  .detail-body {
    padding: 20px;
  }

  .detail-title {
    font-size: 24px;
  }

  .meta-grid {
    grid-template-columns: 1fr;
  }

  .poster {
    height: 190px;
    padding: 20px;
  }

  .poster-md {
    font-size: 44px;
  }
}
</style>
