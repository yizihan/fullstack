import { it, expect, beforeAll } from 'vitest'
import init, { type SqlJsStatic } from 'sql.js'
import { openDatabase } from '../../src/engines/sql/fixtures'
import { execute, tables } from '../../src/engines/sql/database'
import { grade, sameRows } from '../../src/grading/sql'
import relations from '../../src/course/sql/relations'
import paging from '../../src/course/sql/paging'
import { sqlLessons } from '../../src/course/catalog'
import changes from '../../src/course/sql/changes'
import design from '../../src/course/sql/design'
import inflated from '../../src/course/sql/incident'

let SQL: SqlJsStatic
beforeAll(async () => {
  SQL = await init()
})

it('更新和删除都要核对其他记录，不能只看原样本', () => {
  const cancel = changes.tasks[2],
    cleanup = changes.tasks[4]
  expect(grade(SQL, cancel, "UPDATE bookings SET status='CANCELLED' WHERE remark='联调'").message).toContain(
    '换一组',
  )
  expect(grade(SQL, cancel, "UPDATE bookings SET status='CANCELLED', remark=NULL WHERE id=900").pass).toBe(
    false,
  )
  expect(grade(SQL, cleanup, "DELETE FROM bookings WHERE remark='联调'").pass).toBe(false)
  expect(grade(SQL, cleanup, 'DELETE FROM bookings WHERE id=900').pass).toBe(true)
})
it('建表需同时允许合法关系并拒绝重复、孤立引用', () => {
  const task = design.tasks[1]
  if (task.kind !== 'sql') throw Error('应为 SQL 任务')
  expect(grade(SQL, task, task.example.replace('REFERENCES users(id)', '')).pass).toBe(false)
  expect(grade(SQL, task, task.example.replace('PRIMARY KEY', 'UNIQUE')).pass).toBe(false)
  expect(
    grade(SQL, task, task.example.replace('REFERENCES users(id)', 'UNIQUE REFERENCES users(id)')).pass,
  ).toBe(false)
  expect(
    grade(
      SQL,
      task,
      task.example.replace('PRIMARY KEY (booking_id, user_id)', 'PRIMARY KEY (user_id, booking_id)'),
    ).pass,
  ).toBe(true)
})
it('统计排障复现 3 到 7，验证未匹配的成员和房间', () => {
  const base = inflated.tasks[0],
    expanded = inflated.tasks[1],
    report = inflated.tasks[3]
  if (base.kind !== 'sql' || expanded.kind !== 'sql' || report.kind !== 'sql') throw Error('应为 SQL 任务')
  expect(grade(SQL, base, base.example).result?.grid.values).toHaveLength(3)
  expect(grade(SQL, expanded, expanded.example).result?.grid.values).toHaveLength(7)
  const result = grade(SQL, report, report.example)
  expect(result.result?.grid.values.slice(0, 3)).toEqual([
    ['A101', 2, 5],
    ['B202', 1, 2],
    ['C303', 0, 0],
  ])
  expect(
    grade(SQL, report, report.example.replace('DISTINCT b.id', 'DISTINCT m.booking_id')).message,
  ).toContain('换一组')
})

for (const lesson of sqlLessons)
  it(lesson.name + ' · 所有示例、起始错误和空输入', () => {
    for (const task of lesson.tasks) {
      if (task.kind !== 'sql') continue
      const answer = grade(SQL, task, task.example)
      expect(answer.pass, task.id + ': ' + answer.message).toBe(true)
      expect(grade(SQL, task, task.starter).pass, task.id).toBe(false)
      expect(grade(SQL, task, '').pass).toBe(false)
    }
  })

it('启用外键，读出四张表和键，单条语句限制在执行前生效', () => {
  const db = openDatabase(SQL, 'standard')
  try {
    const snapshot = tables(db)
    expect(snapshot).toHaveLength(4)
    expect(snapshot[2].structure.values[1]).toContain('rooms.code')
    expect(() => execute(db, 'DELETE FROM bookings; SELECT 1')).toThrow(/一条/)
    expect(execute(db, "-- 注释\nSELECT ';', count(*) FROM bookings; -- 尾注").grid.values).toEqual([
      [';', 4],
    ])
    expect(() => execute(db, 'INSERT INTO booking_members VALUES (999,1)')).toThrow(/FOREIGN KEY/)
  } finally {
    db.close()
  }
})
it('接受 JOIN 等价解，拒绝写死原样本', () => {
  const task = relations.tasks[2]
  expect(
    grade(
      SQL,
      task,
      'SELECT r.code,r.name,r.capacity FROM bookings b JOIN rooms r ON b.room_code=r.code WHERE b.id=101',
    ).pass,
  ).toBe(true)
  expect(grade(SQL, task, "SELECT code,name,capacity FROM rooms WHERE code='A101'").message).toContain(
    '换一组',
  )
})
it('分页必须稳定，内容比较保留重复行、NULL 和类型', () => {
  expect(grade(SQL, paging.tasks[1], paging.tasks[1].starter).pass).toBe(false)
  expect(grade(SQL, paging.tasks[3], paging.tasks[3].example).pass).toBe(true)
  const a = { columns: ['id'], values: [[1], [null], [1]] }
  expect(sameRows(a, { ...a, values: [[null], [1], [1]] }, false)).toBe(true)
  expect(sameRows(a, { ...a, values: [[null], [1], [1]] }, true)).toBe(false)
  expect(sameRows(a, { ...a, values: [[1], [null], ['1']] }, false)).toBe(false)
  expect(sameRows(a, { ...a, values: [[1], [null], [null]] }, false)).toBe(false)
})
