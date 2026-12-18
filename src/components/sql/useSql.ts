import { ref, shallowRef, watch, onBeforeUnmount, toRaw, type Ref } from 'vue'
import type { Task } from '../../domain'
import type { Request, Response, Table } from '../../engines/sql/types'

export function useSql(
  task: Ref<Task | undefined>,
  code: Ref<string>,
  onResult: (passed: boolean, answer: string) => void,
) {
  const tables = shallowRef<Table[]>([])
  const report = shallowRef<Response>()
  const busy = ref(false)
  const tab = ref('表数据')
  let worker: Worker | undefined
  let timer: ReturnType<typeof setTimeout>
  function stop() {
    clearTimeout(timer)
    worker?.terminate()
    worker = undefined
    busy.value = false
  }
  function send(action: Request['action']) {
    const step = task.value
    if (step?.kind !== 'sql' || busy.value) return
    const answer = code.value
    const engine = (worker ??= new Worker(new URL('../../engines/sql/worker.ts', import.meta.url), {
      type: 'module',
    }))
    const failure = (reason: string) => {
      if (worker !== engine) return
      stop()
      tables.value = []
      report.value = { error: reason }
      tab.value = '运行结果'
      onResult(false, answer)
    }
    busy.value = true
    timer = setTimeout(() => failure('执行超时，试验库已释放。请缩小查询范围或重置试验库。'), 8000)
    engine.onerror = () => failure('数据库工作线程未能加载。请重置试验库或刷新页面。')
    engine.onmessage = ({ data }: MessageEvent<Response>) => {
      if (engine !== worker) return
      clearTimeout(timer)
      busy.value = false
      if (data.tables) tables.value = data.tables
      if (action === 'reset' && !data.error) {
        report.value = undefined
        tab.value = '表数据'
        return
      }
      if (answer !== code.value) {
        report.value = { error: '执行期间代码已更改，未计入进度。试验库操作请查看表数据。' }
        return
      }
      report.value = data
      tab.value = '运行结果'
      onResult(data.feedback?.pass === true, answer)
    }
    engine.postMessage({ task: toRaw(step), action, code: answer } satisfies Request)
  }
  watch(
    task,
    () => {
      stop()
      tables.value = []
      report.value = undefined
      if (task.value?.kind === 'sql') send('reset')
    },
    { immediate: true },
  )
  watch(code, () => {
    report.value = undefined
  })
  onBeforeUnmount(stop)
  return { tables, report, busy, tab, send }
}
