# EventSignUp 前端（普通用户端）

校园活动报名系统的前端，对应需求文档 **v2.0 / 2026-11-25** 的普通用户部分。

技术栈：**Vue 3 + Vite + Vue Router 4 + Pinia + Element Plus + Axios + dayjs**。

本版本只做普通用户端：浏览活动、报名 / 候补、取消报名、查看我的报名。管理端不在本仓库范围内。

第一版不依赖后端：内置了一套与文档接口契约一致的 **Mock 服务**（挂在 axios adapter 上），数据保存在浏览器 `localStorage`，开箱即可完整演示登录、抢名额、候补、补位与报名记录。

---

## 快速开始

要求 Node.js ≥ 18（开发时使用 Node 24 验证）。

```bash
npm install
npm run dev
```

打开终端输出的地址（默认 <http://127.0.0.1:5173>；若端口被占用 Vite 会自动换到 5174 等端口）。

生产构建：

```bash
npm run build
npm run preview
```

> `npm run dev` 使用 `.env.development`，默认 `VITE_USE_MOCK=true`。
> `npm run build` 使用 `.env.production`，默认 `VITE_USE_MOCK=false`，产物对接真实后端。

### 体验账号（Mock 内置）

| 用户名 | 密码 | 说明 |
| --- | --- | --- |
| `alice` | `123456` | 已有正式报名、候补、已取消记录 |
| `bob` | `123456` | 羽毛球赛候补第 1 位 |
| `student12` ~ `student15` | `123456` | 羽毛球赛正式报名者，可用于演示“取消后候补补位” |

登录页右侧可以直接点击填入账号。右上角用户菜单里提供 **重置体验数据**（仅 Mock 模式），会清空浏览器本地数据并恢复种子数据。

### 演示脚本

1. 用 `alice` 登录 → 打开 **羽毛球友谊赛**：名额已满，显示「候补第 2 位」。
2. 打开 **AI 前沿讲座** → 立即报名 → 我的报名：显示报名时留存的活动信息。
3. 打开 **秋季招新宣讲会** → 取消报名 → 名额从 38 变 39，记录变为「已取消」。
4. 用 `student12` 登录 → 取消羽毛球赛正式报名 → 候补第 1 位的 `bob` 自动补位，正式人数仍为 4，名额没有浪费。
5. 活动列表直接标出「已报名 / 候补中」；详情页展示服务端校准倒计时。

---

## 已实现范围

### 活动广场

- 报名中 / 已截止筛选、分页；
- 海报式活动卡片：日期、地点、剩余名额、报名截止；
- 登录后直接显示个人状态：`已报名` / `候补中`。

### 活动详情 / 报名

- 服务端时间校准倒计时（`offset = serverTime - Date.now()`），仅用于展示；
- 按钮状态机（未报名 / 正式 / 候补 / 已取消 / 已截止）；
- 报名表单（姓名、手机号、备注）前后端双重校验；
- 满员时自动进入候补并提示当前排位；
- 取消报名二次确认；正式取消后提示候补补位结果；
- 报名须知与活动信息展示。

### 我的报名

- 全部 / 正式 / 候补 / 已取消筛选；
- 候补排位、报名时间、取消时间；
- 报名时留存的活动信息（标题、地点、时间、截止）；
- 报名截止前可取消。

### 个人中心

- 查看用户名、昵称、加入时间与报名统计；
- 修改昵称，顶部用户信息同步更新；
- 修改密码（校验当前密码、长度与两次输入一致）；
- 快速跳转「我的报名」。

### 基础设施

- Session 会话鉴权：`withCredentials = true`，401 统一清空用户态并跳登录；
- 路由守卫：`requiresAuth`；
- 统一错误码文案映射（10001 / 20001 / 60001–60007 等）；
- 前端内置 Mock 与真实后端零代码切换；
- 响应式布局，适配窄屏。

### 明确不做

管理端、签到、通知、缴费、图片上传、活动取消、CSV 导出、统计看板、操作日志、多级审批。

---

## 切换到真实后端

1. 把 `.env.development` 或 `.env.production` 中的 `VITE_USE_MOCK` 改为 `false`；
2. 开发环境下由 Vite 代理 `/api` 到 `http://localhost:8080`（可用环境变量 `VITE_PROXY_TARGET` 覆盖）；
3. 生产环境由 Nginx 反代 `/api`，前后端同源，无需 CORS。

```bash
# 例如后端在 8081
VITE_PROXY_TARGET=http://localhost:8081 npm run dev
```

业务代码只依赖 `src/api/http.js` 的响应约定：HTTP 200 + `{ code, message, data }`，`code === 0` 时解包 `data`。

---

## 需要后端补充的接口契约

需求文档的接口清单没有覆盖以下内容，前端已做**兼容处理**，但建议后端补齐（Mock 已按此实现）：

| 项 | 说明 | 前端处理 |
| --- | --- | --- |
| `GET /api/users/me` | 返回当前会话用户 `{ uid, id, username, nickname, createdAt }`。Session 模式下刷新页面必须知道“我是谁”。 | 路由守卫首次导航时调用；失败视为未登录。 |
| `PUT /api/users/me` | 修改个人资料，目前支持 `nickname`。 | 个人中心保存后更新本地会话用户。 |
| `POST /api/users/password` | 修改密码，入参 `currentPassword / newPassword`。 | 个人中心表单校验后调用；Mock 校验当前密码。 |
| 详情增加 `myApplication` | `GET /api/events/{id}` 返回当前用户的报名记录（无则 `null`），含 `recordId/status/queuePosition/snapshot`。 | 若字段缺失，前端回落到 `GET /api/my/applications` 匹配 `eventId`。 |
| `GET /api/my/applications` 返回 `serverTime` | 用于校准“是否已过截止时间”的展示。 | 缺失时再请求 `GET /api/time`。 |
| 我的报名项增加 `eventStatus` | `SIGNING / ENDED`，用于决定是否展示取消入口。 | 缺失时按快照截止时间判断，最终以服务端 60005 为准。 |
| 登录 / 注册返回用户信息 | `{ uid, id, username, nickname }`，便于登录后直接进入活动广场。 | 登录后仍会通过 `/users/me` 兜底。 |
| 取消响应增加 `promoted` | 可选，用于提示“候补第一位已自动补位”。 | 无此字段时只提示“已取消报名”。 |

另外，Mock 用 **60007** 兜底「已取消的报名不可重新报名」这一文档未定义的场景；真实后端可自定义错误码，前端优先展示后端 `message`。

---

## 目录结构

```text
.
├─ index.html
├─ vite.config.js              # @ 别名、/api 代理
├─ .env.development            # VITE_USE_MOCK=true
├─ .env.production             # VITE_USE_MOCK=false
└─ src
   ├─ api
   │  ├─ http.js               # axios 实例、解包统一响应、401 事件
   │  ├─ index.js              # users / events / applications / time
   │  └─ errors.js             # ApiError
   ├─ mock
   │  ├─ db.js                 # 种子数据 + localStorage 持久化 + 会话
   │  ├─ server.js             # 用户端路由、状态机、补位逻辑
   │  └─ index.js              # axios adapter 安装
   ├─ router/index.js          # 路由与登录守卫
   ├─ stores/user.js           # 会话用户
   ├─ composables/useServerTime.js
   ├─ constants/status.js      # 状态与错误码文案
   ├─ utils/format.js          # 时间 / 倒计时 / 日期块
   ├─ layouts/AppLayout.vue
   └─ views
      ├─ auth/LoginView.vue
      ├─ events/EventListView.vue
      ├─ events/EventDetailView.vue
      ├─ my/MyApplicationsView.vue
      └─ my/ProfileView.vue
```

---

## Mock 实现说明与局限

- Mock 模拟了：截止扫描（每次请求前懒执行，等价 cron）、名额判断、候补入队、取消补位、幂等重复报名、报名信息留存、会话 2 小时滑动过期。
- 浏览器是单线程，Mock **无法真实验证并发竞争**；并发正确性仍应由后端 MySQL 条件更新 + 单测/压测保证。
- Mock 的密码以明文存在 `localStorage`，仅用于本地演示，真实后端使用 bcrypt。
- 未模拟 Redis 限流与缓存降级；这些属于后端职责。
- 清除体验数据：右上角用户菜单 →「重置体验数据」，或手动删除 `localStorage` 中的 `event-signup:mock-db:v1` 与 `event-signup:mock-sid`。

---

## 验证记录

- `npm run build` 通过。
- 浏览器手工冒烟通过：
  - 活动列表 / 筛选 / 详情 / 未找到 / 已截止；
  - 登录、注册、退出、刷新后会话恢复；
  - 正式报名、满员候补、候补取消、正式取消；
  - **正式取消 → 候补第一位自动补位且正式人数不变**；
  - 我的报名留存信息与当前活动信息隔离（旧地点仍显示报名时值）；
  - 列表个人状态标记、手机端布局；
  - 个人中心修改昵称与密码、顶部昵称同步、密码恢复验证。

---

## 下一步建议

1. 后端按上表补齐契约后，把 `VITE_USE_MOCK` 置为 `false` 联调；
2. 增加 Playwright / Vitest 自动化用例，覆盖按钮状态机与补位流程；
3. 详情页按需轮询或 SSE 刷新剩余名额（当前为进入页面时拉取 + 操作后刷新）。
