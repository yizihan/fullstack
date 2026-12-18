import type { Database, SqlValue } from 'sql.js'
import type { Grid, Result, Table } from './types'

function trimComments(text: string) {
  return text.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/, '')
}
export function execute(db: Database, code: string): Result {
  if (!code.trim() || code.length > 4000 || code.includes('\0'))
    throw Error('请填写一条 SQL，最多 4000 个字符。')
  const source = trimComments(code)
  const op = /^([a-z]+)\b/i.exec(source)?.[1].toUpperCase()
  if (
    !op ||
    (!['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE'].includes(op) && !/^CREATE\s+TABLE\b/i.test(source))
  ) {
    throw Error('本练习支持 SELECT、WITH、INSERT、UPDATE、DELETE 和 CREATE TABLE。一次运行一条语句。')
  }
  const it = db.iterateStatements(source)
  const grid: Grid = { columns: [], values: [] }
  for (const stmt of it) {
    if (trimComments(it.getRemainingSQL()).trim()) throw Error('一次只运行一条 SQL，请分开执行。')
    grid.columns = stmt.getColumnNames()
    while (stmt.step()) {
      if (grid.values.length >= 100) throw Error('结果超过 100 行，请用 WHERE 或 LIMIT 缩小范围。')
      const row = stmt.get()
      if (row.some((v: SqlValue) => v instanceof Uint8Array || (typeof v === 'string' && v.length > 2000)))
        throw Error('本练习只显示短文本、数值和 NULL。')
      grid.values.push(row)
    }
    const changed = ['INSERT', 'UPDATE', 'DELETE'].includes(op) ? db.getRowsModified() : undefined
    return { grid, operation: op, changed }
  }
  throw Error('没有可执行的 SQL。')
}
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"'
export function select(db: Database, sql: string): Grid {
  return execute(db, sql).grid
}
export function tables(db: Database): Table[] {
  const names = select(
    db,
    "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid",
  )
  return names.values.map(([key]) => {
    const name = String(key)
    const cols = select(db, 'SELECT name,type,"notnull",pk FROM pragma_table_info(' + quote(name) + ')')
    const refs = select(db, 'SELECT "from","table","to" FROM pragma_foreign_key_list(' + quote(name) + ')')
    const structure: Grid = {
      columns: ['字段', '类型', '主键次序', '必填', '外键引用'],
      values: cols.values.map(([field, type, required, pk]) => {
        const ref = refs.values.find(([from]) => from === field)
        return [field, type, pk || '·', required || pk ? '是' : '否', ref ? ref[1] + '.' + ref[2] : '·']
      }),
    }
    return { name, structure, data: select(db, 'SELECT * FROM ' + quote(name) + ' LIMIT 100') }
  })
}
export function message(error: unknown) {
  const reason = error instanceof Error ? error.message : String(error)
  const hints: [RegExp, string][] = [
    [/no such table/i, '找不到表，请在“表结构”核对表名。'],
    [/no such column|has no column/i, '字段不存在，请核对列名和别名。文本常量用单引号。'],
    [/ambiguous column/i, '字段名有歧义，请加表名或别名前缀。'],
    [/UNIQUE constraint/i, '主键或唯一键已存在。检查重复组合，或重置试验库后重试。'],
    [/FOREIGN KEY constraint/i, '外键指向的记录不存在，或该记录仍被引用。'],
    [/NOT NULL/i, '必填字段不能为 NULL。'],
    [/syntax error|incomplete input/i, '检查关键字、逗号和括号。本机运行的是 SQLite 语法。'],
    [/CHECK constraint/i, '字段值违反了表的检查约束。'],
    [/misuse of aggregate/i, '分组后的条件应放在 HAVING 中。'],
  ]
  const hint = hints.find(([pattern]) => pattern.test(reason))
  return hint ? hint[1] + ' ' + reason : reason
}
