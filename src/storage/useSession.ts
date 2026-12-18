import { ref, reactive, watch, onUnmounted } from 'vue'
import { key, restore } from './progress'
import { lessons } from '../course/catalog'

export function useSession() {
  const warning = ref('')
  let raw: unknown
  try {
    raw = JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch (error) {
    warning.value =
      error instanceof SyntaxError
        ? '本地存档格式损坏，已打开新的学习进度。'
        : '浏览器存储不可用。当前进度仅在此页面保留。'
  }
  const session = reactive(restore(lessons, raw))
  let timer: ReturnType<typeof setTimeout>
  function save() {
    clearTimeout(timer)
    try {
      localStorage.setItem(key, JSON.stringify(session))
    } catch {
      warning.value = '浏览器存储不可用。当前进度仅在此页面保留。'
    }
  }
  watch(
    session,
    () => {
      clearTimeout(timer)
      timer = setTimeout(save, 250)
    },
    { flush: 'sync' },
  )
  window.addEventListener('pagehide', save)
  onUnmounted(() => {
    window.removeEventListener('pagehide', save)
    save()
  })
  return { session, warning, save }
}
