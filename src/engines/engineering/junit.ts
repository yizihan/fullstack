import { evaluate } from '../expression'
import { observe } from './report'

interface Case {
  people: number
  capacity: number
  expected: boolean
}
export const buggy = 'people > 0 && people < capacity'
export const method = 'static boolean fits(int people, int capacity) {\n  return ' + buggy + ';\n}'
function parseCases(text: string): Case[] {
  const m = /^@CsvSource\s*\(\s*(?:value\s*=\s*)?\{\s*([\s\S]*?)\s*\}\s*\)$/.exec(text)
  if (!m) throw Error('请填写 @CsvSource({ "人数, 容量, 布尔值", … })，每组参数放在一对双引号中。')
  let rest = m[1].trim()
  const cases: Case[] = []
  while (rest) {
    const row = /^"\s*(-?\d+)\s*,\s*(\d+)\s*,\s*(true|false)\s*"\s*(,|$)/.exec(rest)
    if (!row)
      throw Error(
        '第 ' + (cases.length + 1) + ' 组格式不正确。人数和容量用十进制整数，期望值为 true 或 false。',
      )
    const people = Number(row[1]),
      capacity = Number(row[2])
    if (Math.abs(people) > 1000 || capacity < 1 || capacity > 1000)
      throw Error('本题人数范围为 -1000 到 1000，容量范围为 1 到 1000。')
    cases.push({ people, capacity, expected: row[3] === 'true' })
    rest = rest.slice(row[0].length).trim()
  }
  if (!cases.length || cases.length > 12) throw Error('本题支持 1 到 12 组测试数据。')
  return cases
}
function expectedOf(n: number, c: number) {
  return n > 0 && n <= c
}

export function assertion(source: string) {
  const m =
    /^(?:Assertions\s*\.\s*)?assertEquals\s*\(\s*(\w+)\s*,\s*BookingRules\s*\.\s*fits\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)\s*\)\s*;$/.exec(
      source,
    )
  if (!m) throw Error('使用 assertEquals(期望值, BookingRules.fits(人数, 容量)); 进行断言，不要遗漏分号。')
  const [, expect, arg1, arg2] = m
  return observe(
    '断言参数映射',
    ['第一个参数 → ' + expect, '调用 → BookingRules.fits(' + arg1 + ', ' + arg2 + ')'],
    ['用本行 expected 作期望值', expect === 'expected'],
    ['按声明顺序传入 people 和 capacity', arg1 === 'people' && arg2 === 'capacity'],
  )
}
function replay(expression: string, cases: Case[]) {
  return cases.map(({ people, capacity, expected }) => {
    const actual = evaluate(expression, { people, capacity })
    if (typeof actual !== 'boolean') throw Error('fits 必须返回 boolean。')
    return { pass: actual === expected, actual, expected, people, capacity }
  })
}
export function csv(source: string) {
  const cases = parseCases(source)
  const rows = replay(buggy, cases)
  const accurate = cases.every((c) => c.expected === expectedOf(c.people, c.capacity))
  const failed = rows.filter((r) => !r.pass)
  const lines = rows.map(
    (r) =>
      (r.pass ? '通过' : '失败') +
      '  ' +
      r.people +
      ' 人 / ' +
      r.capacity +
      ' 座   期望 ' +
      r.expected +
      '，旧实现 ' +
      r.actual,
  )
  return observe(
    '旧实现 · ' + failed.length + ' / ' + cases.length + ' 组断言失败',
    lines,
    ['期望值符合业务约定，不能靠错误预期制造失败', accurate],
    [
      '覆盖零人、未满、恰好满员和超员',
      cases.some((c) => c.people === 0) &&
        cases.some((c) => c.people > 0 && c.people < c.capacity) &&
        cases.some((c) => c.people === c.capacity) &&
        cases.some((c) => c.people > c.capacity),
    ],
    ['用正确预期暴露恰好满员的错误', accurate && failed.some((r) => r.people === r.capacity)],
  )
}
export function repair(source: string, answers: Record<string, string>) {
  if (!answers.csv || !csv(answers.csv).checks.every(([, ok]) => ok))
    throw Error('缺少合格的参数组，请重做本章测试数据练习。')
  const match = /^return\s+([\s\S]+?)\s*;$/.exec(source)
  if (!match) throw Error('请提交一条完整的 return 语句，末尾加分号。')
  const cases = parseCases(answers.csv)
  const prior = replay(buggy, cases),
    current = replay(match[1], cases)
  const lines = current.map(
    (r, i) =>
      r.people +
      ' 人 / ' +
      r.capacity +
      ' 座   ' +
      prior[i].actual +
      ' → ' +
      r.actual +
      '   期望 ' +
      r.expected,
  )
  const additional = [1, 2, 6, 11, 25].flatMap((capacity) =>
    [-1, 0, 1, capacity - 1, capacity, capacity + 1].map((people) => ({
      people,
      capacity,
      expected: expectedOf(people, capacity),
    })),
  )
  const extra = replay(match[1], additional)
  const miss = extra.find((r) => !r.pass)
  lines.push(
    miss
      ? '额外反例：' +
          miss.people +
          ' 人 / ' +
          miss.capacity +
          ' 座，期望 ' +
          miss.expected +
          '，实际 ' +
          miss.actual
      : '额外回归通过 · 包含负数与其他容量',
  )
  return observe(
    '相同参数 · 修复前 → 修复后',
    lines,
    ['原参数组全部通过', current.every((r) => r.pass)],
    ['换容量和非法人数后仍正确', !miss],
  )
}
