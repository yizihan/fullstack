import type { EngineeringTask } from '../domain'
import { paths, declaration, build, dependency, tree } from '../engines/engineering/maven'
import { lombok } from '../engines/engineering/lombok'
import { assertion, csv, repair } from '../engines/engineering/junit'
import { observe, type Observation } from '../engines/engineering/report'

function inspect(
  rule: EngineeringTask['rule'],
  source: string,
  answers: Record<string, string>,
): Observation {
  if (!source) throw Error('请先填写当前练习。')
  switch (rule) {
    case 'paths':
      return paths(source)
    case 'declaration':
      return declaration(source)
    case 'build':
      return build(source)
    case 'dependency':
    case 'pin':
      return dependency(source, rule === 'pin')
    case 'tree':
      return tree(source)
    case 'constructor':
    case 'getters':
    case 'setters':
      return lombok(source, rule)
    case 'assertion':
      return assertion(source)
    case 'csv':
      return csv(source)
    case 'repair':
      return repair(source, answers)
  }
}
export function checkEngineering(
  task: EngineeringTask,
  source: string,
  answers: Record<string, string> = {},
) {
  try {
    if (source.length > 4000) throw Error('片段过长，本练习上限为 4000 个字符。')
    const result = inspect(task.rule, source.trim(), answers)
    return { ...result, pass: result.checks.length > 0 && result.checks.every(([, ok]) => ok) }
  } catch (error) {
    const message = error instanceof Error ? error.message : '无法检查输入。'
    return { ...observe('片段诊断', [message], ['输入格式在本练习范围内', false]), pass: false }
  }
}
