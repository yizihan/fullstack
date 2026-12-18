import type { Code, Input, Value } from '../domain'
import { evaluate } from './expression'

function invalid(message: string): never {
  throw new Error('结构提示 · ' + message)
}
function generic(code: string) {
  const match = /^(\w+)\s*<\s*(\w+)\s*(?:,\s*(\w+)\s*)?>$/.exec(code)
  if (!match) return invalid('填写泛型类型，如 List<String>。')
  const [, type, key, value] = match
  if ([key, value].includes('int')) invalid('泛型需要引用类型。int 对应的包装类型是 Integer。')
  return { type, key, value }
}
function order(code: string, rooms: Room[], trace: string[]) {
  const match =
    /^Comparator\s*\.\s*comparing(Int)?\s*\(\s*Room\s*::\s*(capacity|id)\s*\)(?:\s*\.\s*thenComparing(Int)?\s*\(\s*Room\s*::\s*(capacity|id)\s*\))?$/.exec(
      code,
    )
  if (!match)
    return invalid('支持 Comparator.comparingInt 或 comparing 起步，使用 Room::字段，可连接 thenComparing。')
  const [, num, first, secondNum, second] = match
  if ((num && first === 'id') || (secondNum && second === 'id')) invalid('id 是 String，不能用整数比较器。')
  const compare = (key: string, a: Room, b: Room) =>
    key === 'capacity' ? a.capacity - b.capacity : key === 'id' ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : 0
  const sorted = [...rooms].sort((a, b) => compare(first, a, b) || compare(second, a, b))
  trace.push(
    '排序键 ' + [first, second].filter(Boolean).join(' → ') + '，结果 ' + sorted.map((r) => r.id).join(', '),
  )
  return sorted
}
interface Room {
  id: string
  capacity: number
  enabled: boolean
}
function readRooms(input: Input): Room[] {
  return String(input.rooms)
    .split(',')
    .filter(Boolean)
    .map((item) => {
      const [id, n, state] = item.split(':')
      return { id, capacity: Number(n), enabled: state !== 'off' }
    })
}
function members(code: string, input: Input, trace: string[]) {
  const { type, key, value } = generic(code)
  if (key !== 'String' || value || !['ArrayList', 'LinkedHashSet', 'HashSet'].includes(type))
    invalid('选择 ArrayList、HashSet 或 LinkedHashSet，成员编号是 String。')
  const ids = [String(input.host), ...String(input.invited).split(',').filter(Boolean)]
  trace.push('加入发起人和邀请 → ' + ids.join(', '))
  if (type === 'HashSet') invalid('HashSet 可以去重，但不保证首次插入的顺序。')
  const result = type === 'ArrayList' ? ids : [...new Set(ids)]
  trace.push(type + ' → ' + result.join(', '))
  return result
}
function booking(code: string, input: Input, trace: string[], answers: Record<string, string>) {
  const { start, end, room } = input
  const valid = evaluate(answers.valid, { start, end }, trace)
  if (!valid) return '时段无效'
  if (members(answers.members, input, trace).length > Number(input.capacity)) return '人数超限'
  for (const [bookedStart, bookedEnd, active] of [
    [540, 600, true],
    [630, 660, false],
  ] as const) {
    const busy = evaluate(
      code,
      { start, end, bookedStart, bookedEnd, active, sameRoom: room === 'A101' },
      trace,
    )
    if (typeof busy !== 'boolean') invalid('占用条件必须返回 boolean。')
    if (busy) return '时段冲突'
  }
  return '可预约'
}
export function simulate(
  task: Code,
  source: string,
  input: Input,
  trace: string[],
  answers: Record<string, string>,
): Value {
  if (source.length > 600) invalid('请将代码片段控制在 600 字符内。')
  const code = source.trim()
  switch (task.model) {
    case 'assignment': {
      const parts = /^(this\s*\.\s*)?capacity\s*=(?!=)\s*(.+)$/.exec(code)
      if (!parts) return invalid('在此处将参数赋给容量字段，省略句尾分号。')
      const result = evaluate(parts[2], input, trace)
      if (typeof result !== 'number') invalid('容量字段需要 int。')
      trace.push(parts[1] ? '写入当前实例字段' : '只更新了同名形参，字段仍为初始值 0')
      return parts[1] ? result : 0
    }
    case 'members':
      return members(code, input, trace).join(',')
    case 'index':
    case 'counts': {
      const { type, key, value } = generic(code)
      if (type !== 'Map' && type !== 'HashMap') invalid('本题用 Map 或 HashMap 声明。')
      const counts = task.model === 'counts'
      if (key !== (counts ? 'Integer' : 'String') || value !== (counts ? 'Integer' : 'Room'))
        invalid('检查键和值的类型及先后顺序。')
      const map = new Map<Value, number>()
      for (const room of readRooms(input)) {
        const k = counts ? room.capacity : room.id
        const v = counts ? (map.get(k) ?? 0) + 1 : room.capacity
        map.set(k, v)
        trace.push(String(k) + ' → ' + (counts ? '数量 ' : 'Room 容量 ') + v)
      }
      return map.get(input.lookup) ?? (counts ? 0 : null)
    }
    case 'catch': {
      const exception = /^(\w+)\s+([A-Za-z_$][\w$]*)$/.exec(code)?.[1]
      if (
        !exception ||
        !['Exception', 'RuntimeException', 'NumberFormatException', 'NullPointerException'].includes(
          exception,
        )
      )
        return invalid('填入异常类型和变量名，如 NullPointerException ex。')
      if (exception === 'Exception' || exception === 'RuntimeException')
        invalid('捕获范围过宽。题目要求只处理数字格式异常。')
      try {
        return evaluate('Integer.parseInt(raw)', input, trace)
      } catch (err) {
        if (
          exception !== 'NumberFormatException' ||
          !(err instanceof Error && err.message.includes('NumberFormatException'))
        )
          throw err
        trace.push('捕获 NumberFormatException，返回 null 给调用方')
        return null
      }
    }
    case 'sort':
      return order(code, readRooms(input), trace)
        .map((r) => r.id)
        .join(',')
    case 'pipeline': {
      const steps = code.match(/(?:filter|sorted|map|toList)\s*\([^()]*\)/g)
      if (!steps || steps.join('.').replace(/\s/g, '') !== code.replace(/\s/g, ''))
        return invalid('只填写以点连接的 Stream 操作，括号内使用命名规则。')
      let rooms = readRooms(input)
      let mapped = false
      for (const [i, step] of steps.entries()) {
        const [, op, arg] = /^(\w+)\s*\(\s*(\w*)\s*\)$/.exec(step) ?? []
        if (mapped && op !== 'toList') invalid('map 后已经是编号，不能继续按 Room 操作。')
        if (op === 'filter' && arg === 'available')
          rooms = rooms.filter((r) => r.enabled && r.capacity >= Number(input.people))
        else if (op === 'sorted' && arg === 'byId') rooms.sort((a, b) => a.id.localeCompare(b.id))
        else if (op === 'map' && arg === 'toId') mapped = true
        else if (op === 'toList' && !arg && mapped && i === steps.length - 1)
          return rooms.map((r) => r.id).join(',')
        else invalid('核对规则名称和操作顺序。toList() 必须在映射编号后结束流水线。')
        trace.push(
          step + ' → [' + rooms.map((r) => (mapped ? r.id : r.id + ':' + r.capacity)).join(', ') + ']',
        )
      }
      return invalid('流水线还没有终止操作。')
    }
    case 'booking':
      return booking(code, input, trace, answers)
    default:
      return evaluate(code, input, trace)
  }
}
