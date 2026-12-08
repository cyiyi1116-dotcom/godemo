<template>
  <div class="page my-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">我的报名</h1>
        <p class="page-subtitle">正式名额、候补排位与报名信息都在这里；取消后记录保留但不可重新报名。</p>
      </div>
      <div class="head-count">
        <span class="head-count-num mono">{{ list.length }}</span>
        <span class="head-count-label">条记录</span>
      </div>
    </div>

    <div class="tabs-row">
      <div class="filter-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="filter-tab"
          :class="{ on: activeTab === tab.value }"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}<span class="tab-count mono">（{{ tabCount(tab.value) }}）</span>
        </button>
      </div>
      <el-button text :loading="loading" @click="load">
        <el-icon><Refresh /></el-icon>
        刷新
      </el-button>
    </div>

    <div v-loading="loading" class="list-wrap">
      <div v-if="filtered.length" class="list">
        <article v-for="item in filtered" :key="item.recordId" class="record panel">
          <div class="record-date">
            <span class="record-md mono">{{ formatMonthDay(item.snapshot?.startTime) }}</span>
            <span class="record-week">{{ formatWeekday(item.snapshot?.startTime) }}</span>
          </div>

          <div class="record-body">
            <div class="record-top">
              <span class="status-dot" :class="statusTone(item.status)">
                {{ statusMeta(item.status).label }}
              </span>
              <span v-if="item.status === 'WAITLIST'" class="queue mono">候补第 {{ item.queuePosition }} 位</span>
              <span v-if="item.eventStatus === 'ENDED'" class="ended-note">活动已截止</span>
              <span class="record-id mono">#{{ item.recordId }}</span>
            </div>

            <h3 class="record-title">{{ item.snapshot?.title || '活动信息' }}</h3>

            <div class="snap-grid">
              <div class="snap-item">
                <span class="snap-label">活动地点</span>
                <span class="snap-value">{{ item.snapshot?.location || '—' }}</span>
              </div>
              <div class="snap-item">
                <span class="snap-label">活动时间</span>
                <span class="snap-value">{{ formatTimeRange(item.snapshot?.startTime, item.snapshot?.endTime) }}</span>
              </div>
              <div class="snap-item">
                <span class="snap-label">报名截止</span>
                <span class="snap-value">{{ formatDateTime(item.snapshot?.deadline) }}</span>
              </div>
              <div class="snap-item">
                <span class="snap-label">报名信息</span>
                <span class="snap-value">{{ item.applicantName }} · {{ item.phone }}</span>
              </div>
            </div>

            <p class="snap-note">以上信息为报名时留存，之后活动内容调整不会影响本记录。</p>

            <div class="record-foot">
              <span class="record-times">
                报名于 {{ formatDateTime(item.createdAt) }}
                <template v-if="item.canceledAt"> · 取消于 {{ formatDateTime(item.canceledAt) }}</template>
              </span>

              <div class="record-actions">
                <router-link :to="{ name: 'event-detail', params: { id: item.eventId } }" class="detail-link">
                  查看活动
                  <el-icon><ArrowRight /></el-icon>
                </router-link>
                <el-button
                  v-if="canCancel(item)"
                  link
                  type="danger"
                  :loading="cancelingId === item.recordId"
                  @click="cancel(item)"
                >
                  取消报名
                </el-button>
                <span v-else-if="item.status !== 'CANCELED'" class="disabled-note">
                  {{ item.eventStatus === 'ENDED' || isPastDeadline(item) ? '已截止' : '不可取消' }}
                </span>
              </div>
            </div>
          </div>
        </article>
      </div>

      <el-empty v-else-if="!loading" :description="emptyText" class="empty">
        <el-button type="primary" @click="router.push({ name: 'events' })">去活动广场看看</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { applicationApi, timeApi } from '@/api'
import { useServerTime } from '@/composables/useServerTime'
import { APPLY_STATUS, errorText } from '@/constants/status'
import {
  formatDateTime,
  formatMonthDay,
  formatTimeRange,
  formatWeekday,
} from '@/utils/format'

const router = useRouter()
const { now, sync } = useServerTime()

const list = ref([])
const loading = ref(false)
const cancelingId = ref(null)
const activeTab = ref('ALL')

const tabs = [
  { value: 'ALL', label: '全部' },
  { value: 'FORMAL', label: '正式报名' },
  { value: 'WAITLIST', label: '候补中' },
  { value: 'CANCELED', label: '已取消' },
]

const filtered = computed(() => {
  if (activeTab.value === 'ALL') return list.value
  return list.value.filter((item) => item.status === activeTab.value)
})

const emptyText = computed(() => {
  if (activeTab.value === 'FORMAL') return '还没有正式报名的活动'
  if (activeTab.value === 'WAITLIST') return '当前没有候补中的活动'
  if (activeTab.value === 'CANCELED') return '没有已取消的报名记录'
  return '你还没有报名过活动'
})

function statusMeta(status) {
  return APPLY_STATUS[status] || { label: status }
}

function statusTone(status) {
  if (status === 'FORMAL') return 'is-formal'
  if (status === 'WAITLIST') return 'is-waitlist'
  return 'is-canceled'
}

function tabCount(value) {
  if (value === 'ALL') return list.value.length
  return list.value.filter((item) => item.status === value).length
}

function isPastDeadline(item) {
  return Date.parse(item.snapshot?.deadline) <= now.value
}

function canCancel(item) {
  // 后端若未返回 eventStatus，则以留存截止时间做展示判断，最终仍由服务端裁决
  const signing = item.eventStatus ? item.eventStatus === 'SIGNING' : true
  return item.status !== 'CANCELED' && signing && !isPastDeadline(item)
}

async function load() {
  loading.value = true
  try {
    const [data, server] = await Promise.all([
      applicationApi.mine(),
      timeApi.now().catch(() => null),
    ])
    list.value = data.list || []
    sync(server?.serverTime || data.serverTime)
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    loading.value = false
  }
}

async function cancel(item) {
  try {
    await ElMessageBox.confirm(
      '取消后名额会释放给候补队列，且不可重新报名。确定取消吗？',
      '取消报名',
      { type: 'warning', confirmButtonText: '确认取消', cancelButtonText: '再想想' },
    )
  } catch {
    return
  }

  cancelingId.value = item.recordId
  try {
    const data = await applicationApi.cancel(item.recordId)
    if (data.promoted) ElMessage.success('已取消报名，候补第一位已自动补位')
    else ElMessage.success('已取消报名')
    await load()
  } catch (err) {
    ElMessage.error(errorText(err))
    if (err.code === 60005) await load()
  } finally {
    cancelingId.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.head-count {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.head-count-num {
  font-size: 32px;
  line-height: 1;
  color: var(--ink);
  letter-spacing: -0.02em;
}

.head-count-label {
  font-size: 12px;
  color: var(--muted);
}

.tabs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--line);
}

.filter-tabs {
  display: flex;
  gap: 24px;
}

.filter-tab {
  position: relative;
  border: 0;
  background: transparent;
  padding: 0 0 10px;
  font-size: 14px;
  color: var(--ink-2);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0;
  transition: color var(--dur-fast) var(--ease);
}

.filter-tab::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: transparent;
}

.filter-tab:hover {
  color: var(--ink);
}

.filter-tab.on {
  color: var(--ink);
  font-weight: 500;
}

.filter-tab.on::after {
  background: var(--accent);
}

.tab-count {
  font-size: 12px;
  color: var(--muted);
}

.filter-tab.on .tab-count {
  color: var(--accent);
}

.tabs-row > .el-button {
  margin-bottom: 8px;
  color: var(--muted);
}

.list-wrap {
  min-height: 200px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.record {
  display: flex;
  overflow: hidden;
}

.record-date {
  flex: none;
  width: 88px;
  padding: 20px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  border-right: 1px dashed var(--line-strong);
  background: var(--sun-soft);
}

.record-md {
  font-size: 19px;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.record-week {
  font-size: 11px;
  color: var(--muted);
}

.record-body {
  flex: 1;
  min-width: 0;
  padding: 18px 20px;
}

.record-top {
  display: flex;
  align-items: center;
  gap: 12px;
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

.status-dot.is-formal::before {
  background: var(--success);
}

.status-dot.is-waitlist::before {
  background: var(--amber);
}

.status-dot.is-canceled::before {
  background: var(--line-strong);
}

.queue {
  font-size: 11.5px;
  color: var(--amber);
}

.ended-note {
  font-size: 11.5px;
  color: var(--muted);
}

.record-id {
  margin-left: auto;
  font-size: 11px;
  color: #a49b8e;
}

.record-title {
  margin: 10px 0 14px;
  font-size: 17px;
  line-height: 1.4;
  font-weight: 500;
  color: var(--ink);
}

.snap-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 14px 16px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 8px;
}

.snap-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.snap-label {
  font-size: 11.5px;
  color: var(--muted);
}

.snap-value {
  font-size: 12.5px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.snap-note {
  margin: 12px 0 0;
  font-size: 11.5px;
  color: var(--muted);
}

.record-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.record-times {
  font-size: 11.5px;
  color: var(--muted);
}

.record-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: none;
}

.detail-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12.5px;
  color: var(--accent);
  font-weight: 500;
}

.detail-link .el-icon {
  font-size: 12px;
}

.disabled-note {
  font-size: 12px;
  color: var(--muted);
}

.empty {
  padding: 46px 0;
  background: var(--surface);
  border: 1px dashed var(--line);
  border-radius: var(--radius-card);
}

@media (max-width: 900px) {
  .snap-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 640px) {
  .record {
    flex-direction: column;
  }

  .record-date {
    width: 100%;
    flex-direction: row;
    align-items: baseline;
    justify-content: flex-start;
    gap: 8px;
    padding: 10px 16px;
    border-right: 0;
    border-bottom: 1px dashed var(--line-strong);
  }

  .snap-grid {
    grid-template-columns: 1fr;
  }

  .record-foot {
    flex-direction: column;
    align-items: flex-start;
  }

  .head-count {
    display: none;
  }
}
</style>
