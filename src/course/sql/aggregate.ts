import type { Lesson } from '../../domain'
import { sql } from './helpers'
export const grouped = "FROM rooms r LEFT JOIN bookings b\n  ON b.room_code = r.code AND b.status = 'ACTIVE'"
export const counts = 'SELECT r.code, COUNT(b.id) AS total\n' + grouped + '\nGROUP BY r.code'
export default {
  id: 'aggregate',
  name: '分组统计',
  minutes: 25,
  file: 'usage.sql',
  title: '空房间的预约次数为什么是 1？',
  scene:
    '运营看板要统计各房间的有效预约次数和填写备注的数量。按原始样本手算，A101 有 2 场，B202 有 1 场，其余为 0。',
  theory:
    'GROUP BY 将同一个键的记录分为一组。COUNT(*) 数行，COUNT(列) 只数该列非 NULL 的行。WHERE 在分组前筛行，HAVING 在分组后筛组。',
  js: 'Object.groupBy(rows, row => row.room_code)',
  sql: 'SELECT room_code, COUNT(*) FROM bookings GROUP BY room_code;',
  reading: [
    '为什么次数不等于利用率？',
    '这里统计预约笔数，不代表占用分钟数。若要计算时间利用率，还需要结束时间、开放时长和重叠处理规则。先给每个指标定义计数单位。',
    '用 LEFT JOIN 给无预约房间补行后，COUNT(*) 会把补出的那一行也计入。COUNT(b.id) 只数真实匹配项。备注为空字符串时 COUNT(remark) 仍会计入。',
  ],
  terms: [
    ['GROUP BY', '按字段组合分组，每组产生一条汇总记录。'],
    ['COUNT', '聚合函数，COUNT(*) 数行，COUNT(表达式) 忽略 NULL。'],
    ['IS NULL', '判断值缺失。使用 = NULL 不会得到真。'],
    ['HAVING', '筛选聚合后的组。'],
    ['DISTINCT', '在指定值范围内去重。COUNT(DISTINCT id) 统计不同的非空编号。'],
  ],
  summary:
    '先确定统计单位。先筛行，再分组，最后筛组。左连接后按右表主键计数才能让未匹配房间得到 0。缺失备注用 IS NULL 检查。',
  tasks: [
    sql(
      'null',
      '找出未填备注的有效预约',
      '从 bookings 中仅返回 ACTIVE 且 remark 缺失的预约 id。',
      "SELECT id FROM bookings WHERE status = 'ACTIVE' AND remark = NULL;",
      "SELECT id FROM bookings\nWHERE status = 'ACTIVE' AND remark IS NULL;",
      '使用 IS NULL 判断缺失。',
      'NULL 表示未知，和空字符串或数字零都不同。',
    ),
    sql(
      'remark',
      '比较两种 COUNT',
      '对全部有效预约返回一行两列，先给出总笔数，再给出 remark 非 NULL 的笔数。',
      "SELECT COUNT(*) FROM bookings WHERE status = 'ACTIVE';",
      "SELECT COUNT(*) AS total, COUNT(remark) AS noted\nFROM bookings WHERE status = 'ACTIVE';",
      '第一项统计行，第二项统计实际填写的字段。',
      '基础样本应得到 3 和 1。没有备注不表示没有预约。',
    ),
    sql(
      'empty',
      '把空房间统计为零',
      '按房间汇总，返回所有房间 code、有效预约数，没有记录的房间要显示 0。',
      'SELECT r.code, COUNT(*)\n' + grouped + '\nGROUP BY r.code;',
      counts + ';',
      '数右表里非空的预约主键。',
      '无匹配时右表所有列都是 NULL。原样本的有效预约数合计为 3。',
    ),
    sql(
      'busy',
      '筛出预约至少两次的房间',
      '只显示有效预约数至少为 2 的房间，返回 code、有效预约数。',
      counts + ';',
      counts + '\nHAVING COUNT(b.id) >= 2;',
      '对聚合后的计数加 HAVING。',
      'WHERE 处理单条预约，HAVING 处理整组。换样本后可能有多个房间达标。',
    ),
  ],
  quiz: [
    ['NULL、空串、"投影" 三行的 COUNT(remark) 是？', ['1', '2', '3'], 1, '只跳过 NULL。'],
    [
      '哪一项适合放在 HAVING？',
      ['每间房总预约数大于 3', '单条预约状态为 ACTIVE', '单条预约备注为空'],
      0,
      '总预约数需要先分组计算。',
    ],
  ],
} satisfies Lesson
