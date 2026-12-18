import { it, expect } from 'vitest'
import { evaluate } from '../../src/engines/expression'
import overlap from '../../src/course/overlap'
import types from '../../src/course/types'

it('两章全部表达式示例通过', () => {
  for (const lesson of [types, overlap])
    for (const task of lesson.tasks)
      if (task.kind === 'expr')
        for (const [input, expected] of task.cases) expect(evaluate(task.example, input)).toBe(expected)
})
it('等价解与单侧误修', () => {
  const cases = overlap.tasks[1].cases!
  const passed = (code: string) => cases.filter(([input, v]) => evaluate(code, input) === v).length
  expect(passed('!(end <= bookedStart || start >= bookedEnd)')).toBe(8)
  expect(passed('start < bookedEnd && bookedStart <= end')).toBe(7)
})
it('先检查类型，再短路求值', () => {
  expect(evaluate('s != null && !s.trim().isEmpty()', { s: null })).toBe(false)
  expect(() => evaluate('false && 3', {})).toThrow(/类型/)
  expect(() => evaluate('s.trim()', { s: null })).toThrow(/NullPointer/)
  expect(() => evaluate('Integer.parseInt("八")', {})).toThrow(/NumberFormat/)
  expect(() => evaluate('window.alert(1)', {})).toThrow(/不支持/)
  expect(evaluate('1 + 2 * 3 == 7 && 5 / 2 == 2', {})).toBe(true)
})
