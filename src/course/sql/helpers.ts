import type { SqlTask } from '../../domain'

export function sql(
  id: string,
  title: string,
  goal: string,
  starter: string,
  example: string,
  hint: string,
  note: string,
  rule: SqlTask['rule'] = 'rows',
  fixture: SqlTask['fixture'] = 'standard',
): SqlTask {
  return { id, kind: 'sql', title, goal, starter, example, hint, note, rule, fixture }
}
