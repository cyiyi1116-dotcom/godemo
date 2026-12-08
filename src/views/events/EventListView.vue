<template>
  <div class="page events-page">
    <header class="board-head">
      <div class="board-copy">
        <p class="board-kicker">活动广场</p>
        <h1>校园活动</h1>
        <p class="board-desc">浏览活动、在线报名；名额满后进入候补，状态随时可查。</p>
      </div>
      <div class="board-side">
        <div v-if="heroEvents.length" class="poster-stack" aria-hidden="true">
          <div
            v-for="(item, index) in heroEvents"
            :key="item.id"
            class="mini-poster"
            :class="[`mini-${posterTone(item.id)}`, `mini-${index}`]"
          >
            <span class="mini-kicker">活动</span>
            <span class="mini-date mono">{{ formatMonthDay(item.startTime) }}</span>
            <span class="mini-rule" />
          </div>
        </div>

        <div class="board-today">
          <span class="today-date mono">{{ todayLabel }}</span>
          <span class="today-meta">{{ todayWeek }} · 今天</span>
        </div>
      </div>
    </header>

    <div class="toolbar">
      <div class="filter-tabs">
        <button
          v-for="filter in filters"
          :key="filter.label"
          type="button"
          class="filter-tab"
          :class="{ on: status === filter.value }"
          @click="selectStatus(filter.value)"
        >
          {{ filter.label }}
        </button>
      </div>
      <span class="toolbar-count mono">共 {{ total }} 场</span>
    </div>

    <div v-loading="loading" class="grid-wrap">
      <div v-if="list.length" class="grid">
        <article
          v-for="event in list"
          :key="event.id"
          class="event-card"
          role="button"
          tabindex="0"
          @click="openEvent(event)"
          @keyup.enter="openEvent(event)"
        >
          <div class="poster" :class="[`poster-${posterTone(event.id)}`, { 'has-image': event.coverUrl }]">
            <img v-if="event.coverUrl" :src="event.coverUrl" :alt="event.title" class="poster-img" />

            <span class="poster-status" :class="{ 'is-ended': event.status === 2 }">
              {{ statusLabel(event.status) }}
            </span>

            <span v-if="myState[event.id]" class="poster-mine" :class="`is-${myState[event.id].toLowerCase()}`">
              {{ myState[event.id] === 'FORMAL' ? '已报名' : '候补中' }}
            </span>

            <div class="poster-date">
              <span class="poster-md mono">{{ formatMonthDay(event.startTime) }}</span>
              <span class="poster-when">{{ formatWeekdayTime(event.startTime) }}</span>
            </div>

            <span class="poster-remain mono">
              {{ event.status === 1 ? (event.remaining > 0 ? `余 ${event.remaining}` : '已满') : `共 ${event.maxApply} 人` }}
            </span>
          </div>

          <div class="card-body">
            <h3 class="card-title">{{ event.title }}</h3>

            <p class="meta">
              <el-icon><Location /></el-icon>
              <span>{{ event.location }}</span>
            </p>
            <p class="meta">
              <el-icon><Clock /></el-icon>
              <span>{{ formatTimeRange(event.startTime, event.endTime) }}</span>
            </p>

            <div class="card-foot">
              <span class="deadline mono">截止 {{ formatDateTime(event.deadline) }}</span>
              <span class="more">查看详情 <el-icon><ArrowRight /></el-icon></span>
            </div>
          </div>
        </article>
      </div>

      <el-empty v-else-if="!loading" :description="emptyText" class="empty">
        <el-button v-if="status !== ''" plain @click="selectStatus('')">查看全部活动</el-button>
      </el-empty>
    </div>

    <div v-if="total > pageSize" class="pager">
      <el-pagination
        v-model:current-page="page"
        background
        layout="prev, pager, next"
        :total="total"
        :page-size="pageSize"
        @current-change="load"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { applicationApi, eventApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { errorText } from '@/constants/status'
import {
  formatDateTime,
  formatMonthDay,
  formatTimeRange,
  formatWeekday,
  formatWeekdayTime,
} from '@/utils/format'

const router = useRouter()
const store = useUserStore()

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 9
const status = ref('')
const loading = ref(false)
const myState = ref({})

const todayLabel = formatMonthDay(new Date())
const todayWeek = formatWeekday(new Date())

const filters = [
  { value: '', label: '全部' },
  { value: 1, label: '报名中' },
  { value: 2, label: '已截止' },
]

const emptyText = computed(() => {
  if (status.value === 1) return '暂时没有正在报名的活动'
  if (status.value === 2) return '暂时没有已截止的活动'
  return '还没有发布任何活动'
})

const heroEvents = computed(() => list.value.slice(0, 3))

function statusLabel(value) {
  if (value === 1) return '报名中'
  if (value === 2) return '已截止'
  return '草稿'
}

function posterTone(id) {
  return ['cobalt', 'tangerine', 'teal'][id % 3]
}

function openEvent(event) {
  router.push({ name: 'event-detail', params: { id: event.id } })
}

function selectStatus(value) {
  if (status.value === value) return
  status.value = value
  page.value = 1
  load()
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize }
    if (status.value !== '') params.status = status.value
    const data = await eventApi.list(params)
    list.value = data.list
    total.value = data.total
  } catch (err) {
    ElMessage.error(errorText(err))
  } finally {
    loading.value = false
  }
}

async function loadMyState() {
  if (!store.isLoggedIn) {
    myState.value = {}
    return
  }
  try {
    const data = await applicationApi.mine()
    const map = {}
    for (const item of data.list || []) {
      if (item.status === 'FORMAL' || item.status === 'WAITLIST') map[item.eventId] = item.status
    }
    myState.value = map
  } catch {
    myState.value = {}
  }
}

onMounted(() => {
  load()
  loadMyState()
})
</script>

<style scoped>
.events-page {
  padding-top: 48px;
}

.board-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  padding-bottom: 28px;
  border-bottom: 1px solid var(--line);
}

.board-kicker {
  margin: 0 0 10px;
  font-size: 12px;
  color: var(--muted);
}

.board-head h1 {
  margin: 0;
  font-size: 44px;
  line-height: 1.1;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.board-desc {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-2);
}

.board-side {
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 36px;
}

.poster-stack {
  display: flex;
  align-items: center;
  padding: 10px 8px 4px;
}

.mini-poster {
  width: 84px;
  height: 112px;
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(23, 26, 33, 0.14);
}

.mini-cobalt {
  background: var(--cobalt);
}

.mini-tangerine {
  background: var(--accent);
}

.mini-teal {
  background: var(--teal);
}

.mini-0 {
  transform: rotate(-7deg) translateY(6px);
  z-index: 1;
}

.mini-1 {
  transform: rotate(2deg) translateY(-4px);
  margin-left: -12px;
  z-index: 2;
}

.mini-2 {
  transform: rotate(8deg) translateY(8px);
  margin-left: -12px;
  z-index: 3;
}

.mini-kicker {
  font-size: 9px;
  letter-spacing: 0.14em;
  color: rgba(255, 255, 255, 0.62);
}

.mini-date {
  font-size: 20px;
  line-height: 1;
  letter-spacing: -0.02em;
}

.mini-rule {
  width: 22px;
  height: 1px;
  background: rgba(255, 255, 255, 0.45);
}

.board-today {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-bottom: 4px;
}

.today-date {
  display: inline-block;
  font-size: 34px;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--ink);
  background: var(--sun);
  padding: 4px 10px;
  border-radius: 4px;
}

.today-meta {
  font-size: 12px;
  color: var(--muted);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 28px 0 20px;
}

.filter-tabs {
  display: flex;
  gap: 24px;
}

.filter-tab {
  position: relative;
  border: 0;
  background: transparent;
  padding: 0 0 8px;
  font-size: 14px;
  color: var(--ink-2);
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease);
}

.filter-tab::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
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

.toolbar-count {
  font-size: 12px;
  color: var(--muted);
}

.grid-wrap {
  min-height: 220px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.event-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  overflow: hidden;
  cursor: pointer;
  outline: none;
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--dur-fast) var(--ease),
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}

.event-card:hover,
.event-card:focus-visible {
  transform: translateY(-2px);
  border-color: var(--line-strong);
  box-shadow: var(--shadow-float);
}

.poster {
  position: relative;
  height: 152px;
  padding: 16px;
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

.poster-status {
  position: relative;
  align-self: flex-start;
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--paper);
  color: var(--ink);
  font-size: 11px;
}

.poster-status.is-ended {
  background: rgba(244, 247, 251, 0.16);
  color: rgba(244, 247, 251, 0.72);
}

.poster-mine {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--paper);
  color: var(--ink);
  font-size: 11px;
}

.poster-mine.is-formal {
  color: var(--success);
}

.poster-mine.is-waitlist {
  color: var(--amber);
}

.poster-date {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-self: flex-start;
}

.poster-md {
  font-size: 32px;
  line-height: 1;
  letter-spacing: -0.02em;
}

.poster-when {
  font-size: 12px;
  color: rgba(244, 247, 251, 0.66);
}

.poster-remain {
  position: absolute;
  right: 16px;
  bottom: 16px;
  font-size: 12px;
  color: rgba(244, 247, 251, 0.72);
}

.poster.has-image .poster-status,
.poster.has-image .poster-mine,
.poster.has-image .poster-date,
.poster.has-image .poster-remain {
  background: var(--paper);
  color: var(--ink);
  border-radius: 4px;
  padding: 6px 8px;
}

.poster.has-image .poster-mine {
  position: absolute;
  padding: 3px 8px;
}

.poster.has-image .poster-mine.is-formal {
  color: var(--success);
}

.poster.has-image .poster-mine.is-waitlist {
  color: var(--amber);
}

.poster.has-image .poster-status {
  padding: 3px 8px;
}

.poster.has-image .poster-when {
  color: var(--ink-2);
}

.poster.has-image .poster-remain {
  padding: 3px 8px;
}

.card-body {
  padding: 16px 18px 14px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card-title {
  margin: 0 0 12px;
  font-size: 16px;
  line-height: 1.45;
  font-weight: 500;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 46px;
}

.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 12.5px;
  color: var(--ink-2);
}

.meta .el-icon {
  color: var(--muted);
  font-size: 14px;
  flex: none;
}

.meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-foot {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.deadline {
  font-size: 11.5px;
  color: var(--muted);
}

.more {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  color: var(--accent);
  font-weight: 500;
  white-space: nowrap;
}

.more .el-icon {
  font-size: 12px;
}

.empty {
  padding: 40px 0;
  background: var(--surface);
  border: 1px dashed var(--line);
  border-radius: var(--radius-card);
}

.pager {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

@media (max-width: 1024px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .poster-stack {
    display: none;
  }
}

@media (max-width: 760px) {
  .events-page {
    padding-top: 32px;
  }

  .board-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
  }

  .board-side {
    width: 100%;
  }

  .board-head h1 {
    font-size: 34px;
  }

  .board-today {
    align-items: flex-start;
  }

  .today-date {
    font-size: 32px;
  }

  .grid {
    grid-template-columns: 1fr;
  }

  .toolbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
