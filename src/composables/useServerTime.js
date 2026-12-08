import { onMounted, onUnmounted, ref } from 'vue'

/**
 * 服务端时间校准：
 * offset = serverTime - Date.now()，所有倒计时都基于校准后的时间展示。
 * 注意：仅用于展示，任何“能不能报名/取消”的判断都由后端完成。
 */
export function useServerTime() {
  const offset = ref(0)
  const now = ref(Date.now())
  let timer = null

  function sync(serverTime) {
    if (Number.isFinite(serverTime)) offset.value = serverTime - Date.now()
    now.value = Date.now() + offset.value
  }

  onMounted(() => {
    sync()
    timer = setInterval(() => {
      now.value = Date.now() + offset.value
    }, 1000)
  })

  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })

  return { now, offset, sync }
}
