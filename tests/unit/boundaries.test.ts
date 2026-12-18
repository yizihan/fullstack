import { it, expect } from 'vitest'
import { javaLessons as lessons } from '../../src/course/catalog'
import { evaluate } from '../../src/engines/expression'
import { check } from '../../src/grading/check'

it('输入范围外不给 Java 编译结论', () => {
  for (const code of [
    'constructor',
    'window.x',
    'System.exit(0)',
    '1;',
    '1'.repeat(602),
    '('.repeat(40) + '1' + ')'.repeat(40),
  ]) {
    expect(() => evaluate(code, {})).toThrow()
  }
  expect(() => evaluate('a == b', { a: 'A', b: 'A' })).toThrow(/引用身份/)
})
it('整除向零截断，短路跳过错误，类型检查覆盖两侧', () => {
  expect(evaluate('-5 / 2', {})).toBe(-2)
  expect(evaluate('true || 1 / 0 > 0', {})).toBe(true)
  expect(() => evaluate('true || 1 / 0', {})).toThrow(/类型/)
  expect(() => evaluate('1/0', {})).toThrow(/除数/)
  expect(evaluate('n != null && n.trim().equals("A")', { n: ' A ' })).toBe(true)
})
it('综合回归使用之前的答案并阻止写死样本', () => {
  const task = lessons.at(-1)!.tasks.at(-1)!
  if (task.kind !== 'model') throw Error('回归应使用代码任务')
  const answers = { valid: 'start < end', members: 'LinkedHashSet<String>' }
  expect(check(task, 'false', answers).some((r) => !r.pass)).toBe(true)
  expect(check(task, task.example, { ...answers, members: 'ArrayList<String>' })[0].actual).toBe('人数超限')
  expect(check(task, task.example, { ...answers, valid: 'true' })[3].pass).toBe(false)
})
it('操作链接受等价顺序，拒绝错误目标类型', () => {
  const task = lessons[10].tasks[2]
  if (task.kind !== 'model') throw Error('应为结构题')
  expect(check(task, 'sorted(byId).filter(available).map(toId).toList()').every((r) => r.pass)).toBe(true)
  expect(check(task, 'map(toId).filter(available).toList()')[0].why).toMatch(/编号/)
})
