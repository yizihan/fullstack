import type { Database, SqlJsStatic } from 'sql.js'
import type { SqlTask } from '../domain'
import { openDatabase } from '../engines/sql/fixtures'
import { execute, message, select, tables } from '../engines/sql/database'
import type { Feedback, Grid, Result } from '../engines/sql/types'

export function sameRows(actual: Grid, expected: Grid, ordered: boolean) {
  if (actual.columns.length !== expected.columns.length || actual.values.length !== expected.values.length)
    return false
  const rows = (grid: Grid) => {
    const keys = grid.values.map((row) => JSON.stringify(row))
    return ordered ? keys : keys.sort()
  }
  const left = rows(actual),
    right = rows(expected)
  return left.every((value, i) => value === right[i])
}

function schemaIssue(db: Database) {
  const cols = select(
    db,
    "SELECT name, upper(type), [notnull], pk FROM pragma_table_info('booking_members')",
  ).values
  if (cols.length !== 2) return '仅创建 booking_members 表的两个关联字段。'
  const refs = select(
    db,
    "SELECT [from], [table], [to] FROM pragma_foreign_key_list('booking_members')",
  ).values
  for (const [name, parent] of [
    ['booking_id', 'bookings'],
    ['user_id', 'users'],
  ]) {
    const col = cols.find(([field]) => field === name)
    if (!col || col[1] !== 'INTEGER' || !col[2] || !col[3])
      return name + ' 必须是 INTEGER NOT NULL，并参与联合主键。'
    if (
      !refs.some(
        ([field, table, target]) =>
          field === name && table === parent && (target === 'id' || target === null),
      )
    )
      return name + ' 应引用 ' + parent + ' 的主键 id。'
  }
  const insert = (a: number, b: number) =>
    db.run('INSERT INTO booking_members (booking_id,user_id) VALUES (?,?)', [a, b])
  insert(101, 1)
  insert(101, 2)
  insert(102, 1)
  if (select(db, 'SELECT * FROM booking_members').values.length !== 3)
    return '合法成员关系应允许同一用户参加多场会议。'
  for (const [a, b, reason] of [
    [101, 1, 'UNIQUE'],
    [999, 1, 'FOREIGN KEY'],
    [101, 999, 'FOREIGN KEY'],
  ] as const) {
    try {
      insert(a, b)
      return '应拒绝 ' + a + ' / ' + b + '。检查重复和孤立关联。'
    } catch (error) {
      if (!String(error).includes(reason)) throw error
    }
  }
  return ''
}
function checkMutation(db: Database, ref: Database, result: Result, expected: Result) {
  if (result.operation !== expected.operation) return '本步需要执行 ' + expected.operation + ' 操作。'
  if (result.changed !== expected.changed)
    return '应影响 ' + expected.changed + ' 行，实际影响 ' + result.changed + ' 行。请先查询目标范围。'
  const target = tables(ref),
    actual = tables(db)
  if (
    actual.length !== target.length ||
    target.some((table, i) => actual[i].name !== table.name || !sameRows(actual[i].data, table.data, false))
  )
    return '写入后的数据不一致。请核对目标编号、各字段的值和其他记录是否保持原样。'
  return ''
}
function compare(task: SqlTask, code: string, db: Database, ref: Database): Feedback {
  if (task.rule === 'rows' || task.rule === 'ordered') {
    db.run('PRAGMA query_only=ON')
    const result = execute(db, code)
    const expected = execute(ref, task.example).grid
    const pass = sameRows(result.grid, expected, task.rule === 'ordered')
    if (!pass) {
      const grid = result.grid
      const reason =
        grid.columns.length !== expected.columns.length
          ? '返回列数不符。请按要求选取字段。'
          : grid.values.length !== expected.values.length
            ? '期望 ' +
              expected.values.length +
              ' 行，实际 ' +
              grid.values.length +
              ' 行。检查筛选条件或关联产生的重复行。'
            : sameRows(grid, expected, false)
              ? '内容正确，顺序不符。请核对排序方向和同值时的次排序键。'
              : '数据不一致，请核对列的顺序、值、类型和 NULL。'
      return { result, expected, pass, message: reason }
    }
    return { result, pass, message: '查询结果正确。' }
  }
  const result = execute(db, code)
  if (task.rule === 'schema') {
    const issue = result.operation === 'CREATE' ? schemaIssue(db) : '请创建成员关系表。'
    return {
      result,
      pass: !issue,
      message: issue || '通过建表检查。合法关系可写入，重复成员和两种孤立关联都被拒绝。',
    }
  }
  const issue = checkMutation(db, ref, result, execute(ref, task.example))
  return { result, pass: !issue, message: issue || '影响行数和所有表的数据均符合预期。' }
}
export function grade(SQL: SqlJsStatic, task: SqlTask, code: string): Feedback {
  let visible: Feedback | undefined
  for (const variant of [false, true]) {
    const db = openDatabase(SQL, task.fixture, variant)
    const ref = openDatabase(SQL, task.fixture, variant)
    try {
      const verdict = compare(task, code, db, ref)
      if (!verdict.pass)
        return variant
          ? { ...visible, pass: false, message: '原样本正确，换一组数据后未通过。' + verdict.message }
          : verdict
      if (!variant) visible = verdict
    } catch (error) {
      return { ...visible, pass: false, message: (variant ? '换一组数据后失败。' : '') + message(error) }
    } finally {
      db.close()
      ref.close()
    }
  }
  return { ...visible!, message: visible!.message + ' 已验证两组数据。' }
}
