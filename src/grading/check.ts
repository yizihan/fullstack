import type { Code, Row } from '../domain'
import { simulate } from '../engines/models'
export function check(task: Code, code: string, answers: Record<string, string> = {}, only?: number): Row[] {
  return task.cases.flatMap(([input, expected, reason], i): Row[] => {
    if (only !== undefined && i !== only) return []
    const trace: string[] = []
    try {
      if (!code.trim()) throw new Error('请先填写高亮行，再验证。')
      const actual = simulate(task, code, input, trace, answers)
      const pass = actual === expected
      const why = pass
        ? '符合预期'
        : typeof actual !== typeof expected
          ? '结果类型不符，请检查文本、整数和布尔值的区别。'
          : (reason ?? '结果与预期不同。试着代入这组输入，检查边界和操作顺序。')
      return [{ input, actual, expected, trace, pass, why }]
    } catch (error) {
      return [
        {
          input,
          expected,
          trace,
          pass: false,
          why: error instanceof Error ? error.message : '无法检查此片段。',
        },
      ]
    }
  })
}
