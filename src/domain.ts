export type Value = string | number | boolean | null
export type Input = Record<string, Value>
export type Sample = [Input, Value, string?]
export type Question = [string, string[], number, string]

interface Base {
  id: string
  title: string
  goal: string
  hint: string
  note: string
  example: string
}
export interface Code extends Base {
  kind: 'expr' | 'model'
  context: string
  starter: string
  cases: Sample[]
  model?: 'assignment' | 'members' | 'index' | 'counts' | 'catch' | 'sort' | 'pipeline' | 'booking'
}
export interface Investigation extends Base {
  kind: 'case'
  records: [string, string][]
  question: Question
}
export interface SqlTask extends Base {
  kind: 'sql'
  starter: string
  fixture: 'standard' | 'pending' | 'cancelled' | 'design'
  rule: 'rows' | 'ordered' | 'insert' | 'update' | 'delete' | 'schema'
}
export interface EngineeringTask extends Base {
  kind: 'engineering'
  starter: string
  file: string
  language: 'plaintext' | 'java' | 'xml' | 'shell'
  rule:
    | 'paths'
    | 'declaration'
    | 'build'
    | 'dependency'
    | 'tree'
    | 'pin'
    | 'constructor'
    | 'getters'
    | 'setters'
    | 'assertion'
    | 'csv'
    | 'repair'
  material: [string, string]
}
export type Task = Code | Investigation | SqlTask | EngineeringTask
export interface Lesson {
  id: string
  title: string
  name: string
  minutes: number
  file: string
  scene: string
  theory: string
  reading: [string, string, string]
  js: string
  java?: string
  sql?: string
  terms: [string, string][]
  summary: string
  tasks: Task[]
  quiz: [Question, Question]
}
export interface Row {
  input: Input
  expected: Value
  actual?: Value
  pass: boolean
  trace: string[]
  why: string
}
export const show = (value: Value) => JSON.stringify(value)
export const inputs = (input: Input) =>
  Object.entries(input)
    .map(([k, v]) => k + ' = ' + show(v))
    .join('，')
export const numberOf = (index: number) => String(index + 1).padStart(2, '0')
