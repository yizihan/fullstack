import type { Code, Investigation, Question, Sample } from '../domain'

export function exercise(
  id: string,
  title: string,
  goal: string,
  context: string,
  starter: string,
  example: string,
  hint: string,
  note: string,
  cases: Sample[],
  model?: Code['model'],
): Code {
  return {
    id,
    title,
    goal,
    context,
    starter,
    example,
    hint,
    note,
    cases,
    kind: model ? 'model' : 'expr',
    model,
  }
}
export function incident(
  id: string,
  title: string,
  goal: string,
  records: Investigation['records'],
  question: Question,
  hint: string,
  example: string,
  note: string,
): Investigation {
  return { kind: 'case', id, title, goal, records, question, hint, example, note }
}
