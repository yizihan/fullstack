import type { QueryExecResult } from 'sql.js'
import type { SqlTask } from '../../domain'

export type Grid = QueryExecResult
export interface Result {
  grid: Grid
  changed?: number
  operation: string
}
export interface Table {
  name: string
  data: Grid
  structure: Grid
}
export interface Feedback {
  pass: boolean
  message: string
  result?: Result
  expected?: Grid
}
export interface Request {
  task: SqlTask
  action: 'reset' | 'run' | 'grade'
  code: string
}
export interface Response {
  tables?: Table[]
  feedback?: Feedback
  result?: Result
  error?: string
}
