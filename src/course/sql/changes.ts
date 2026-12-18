import type { Lesson } from '../../domain'
import { sql } from './helpers'
const scope = 'SELECT id, room_code, status FROM bookings WHERE id = 900;'
const insert =
  "INSERT INTO bookings (id, room_code, owner_id, start_min, status, remark)\nVALUES (900, 'A101', 2, 720, 'ACTIVE', '联调');"
export default {
  id: 'changes',
  name: '增删改查',
  minutes: 28,
  file: 'cancel.sql',
  title: '用户点了取消，为什么历史记录也没了？',
  scene: '联调一个预约的完整生命周期。先创建 900 号测试预约，取消后保留记录，最后按编号清理这笔测试数据。',
  theory:
    '新增用 INSERT，修改用 UPDATE，物理删除用 DELETE。真实取消只改状态。先用 SELECT 确认范围，再对同一条件写入。每步自动提供对应快照，可以放心试错。',
  js: 'bookings.find(b => b.id === 900)',
  sql: 'SELECT * FROM bookings WHERE id = 900;',
  reading: [
    '如何判断写入结果是否正确？',
    '执行成功不等于改对了。先确认目标编号和当前状态，写入后核对受影响行数，再查询那一行。比如状态已经取消时，再次按 ACTIVE 条件更新应匹配零行。',
    '“运行 SQL”只改变当前试验库。点“表数据”核对后可继续写查询。“检查答案”从本步的初始快照独立执行，避免上一次试错污染结果。其他测试记录可能和 900 有相同备注。',
  ],
  terms: [
    ['CRUD', 'Create、Read、Update、Delete，即新增、读取、修改和删除。'],
    ['INSERT INTO / VALUES', '指定写入表、列清单和对应的值，列和值按位置匹配。'],
    ['UPDATE / SET', '指定要修改的表和字段。省略 WHERE 会匹配全表。'],
    ['DELETE FROM', '物理删除匹配行。取消记录仍有审计价值，通常保留。'],
    ['affected rows', '受影响行数。SQLite 的计数不等同于实际发生值变化的记录数。'],
    ['start_min', '从当天零点起算的分钟数，720 表示 12:00。'],
  ],
  summary:
    '用主键定位写入目标，取消时把 ACTIVE 更新为 CANCELLED，保留历史。只有明确要求清理的测试记录才删除。每次写入都要复查影响行数和未命中记录。',
  tasks: [
    sql(
      'insert',
      '创建一笔联调预约',
      '向 bookings 插入 id 900、房间 A101、发起人 2、开始分钟 720、状态 ACTIVE、备注“联调”。',
      "INSERT INTO bookings (id, room_code, owner_id, start_min, status, remark)\nVALUES (900, 'A101', 2, 720, 'ACTIVE', NULL);",
      insert,
      '列与值一一对应。文本值要用单引号。',
      '主键不能重复，房间和发起人需要已存在。插入成功后可在试验库查询 900。',
      'insert',
    ),
    sql(
      'scope',
      '先核对要取消的范围',
      '已预置新增后的快照。只查 900 号预约，依次返回 id、room_code、status。',
      "SELECT id, room_code, status FROM bookings WHERE room_code = 'A101';",
      scope,
      '房间有多场预约，使用主键定位。',
      '请确认当前为 ACTIVE，且只命中目标行。',
      'rows',
      'pending',
    ),
    sql(
      'cancel',
      '取消并保留记录',
      '仅将 900 号预约的状态改成 CANCELLED，保留所有其他字段和其他预约。',
      "UPDATE bookings SET status = 'CANCELLED'\nWHERE room_code = 'A101';",
      "UPDATE bookings SET status = 'CANCELLED'\nWHERE id = 900 AND status = 'ACTIVE';",
      '把上一步的编号条件放到 WHERE，可同时限定旧状态。',
      '按房间取消会误改其他预约。加上旧状态条件后重复执行可观察影响行数归零。',
      'update',
      'pending',
    ),
    sql(
      'audit',
      '复查取消结果',
      '预置取消后的快照。查询 900 号预约的 id、status 和 remark，确认备注还在。',
      'SELECT id, status FROM bookings WHERE id = 900;',
      'SELECT id, status, remark FROM bookings WHERE id = 900;',
      '复查主键、修改字段和一个未修改字段。',
      '状态已变，备注仍在。取消后保留记录才能查到这次操作。',
      'rows',
      'cancelled',
    ),
    sql(
      'cleanup',
      '只清理 900 号测试记录',
      '清理已经取消的 900 号测试预约。其他取消记录和联调记录必须保留。',
      "DELETE FROM bookings WHERE status = 'CANCELLED';",
      "DELETE FROM bookings\nWHERE id = 900 AND status = 'CANCELLED';",
      '先用运行 SQL 查看符合条件的行，再换成 DELETE FROM。',
      '这一步是清理测试数据。真实用户取消时只做状态变更。',
      'delete',
      'cancelled',
    ),
  ],
  quiz: [
    [
      '只按 room_code 更新状态有什么风险？',
      ['同房间其他预约被修改', '只会更新第一条', '无法使用 SQL'],
      0,
      '房间编号不能唯一确定一笔预约。',
    ],
    [
      '为什么取消后仍应能查询到这条预约？',
      ['保证房间永久被占用', '保留历史记录以便核对', '为了多返回几行'],
      1,
      '记录仍存在，可用状态判断是否占用。',
    ],
  ],
} satisfies Lesson
