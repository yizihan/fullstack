import type { Lesson } from '../../domain'
import { incident } from '../helpers'
import { sql } from './helpers'
const expanded = "FROM bookings b\nJOIN booking_members m ON m.booking_id = b.id\nWHERE b.status = 'ACTIVE'"
const report =
  "FROM rooms r\nLEFT JOIN bookings b ON b.room_code = r.code AND b.status = 'ACTIVE'\nLEFT JOIN booking_members m ON m.booking_id = b.id\nGROUP BY r.code"
export default {
  id: 'inflated',
  name: '统计排障',
  minutes: 30,
  file: 'report.sql',
  title: '排障 · 预约列表有 3 条，报表却显示 7 条',
  scene: '同一份数据，列表和运营报表都只查有效预约。请用 SQL 重建现场，找出差异，再给出逐房间的修复结果。',
  theory:
    '先定义一行代表的业务对象，再比较不同阶段的行数。看板需要同时展示“预约笔数”和“参会人次”。同一人参加两场会议，算两个人次。',
  js: 'new Set(rows.map(row => row.bookingId)).size',
  sql: 'COUNT(DISTINCT b.id)',
  reading: [
    '排障时如何减少干扰？',
    '先固定过滤条件，比较只查 bookings 与加入 booking_members 后的结果。查看连接键是否重复，再判断是否需要保留每个配对。',
    '最后让没有有效预约的房间和没有成员的预约也参与复测。检查总数和分房间结果，避免只对原始数字做特殊处理。',
  ],
  terms: [
    ['cardinality', '基数。这里关注一条预约可以匹配几条成员记录。'],
    ['DISTINCT', '对指定的编号去重。选择预约编号与选择用户编号，统计的对象不同。'],
    ['COUNT(*)', '按连接后的结果行计数，既可能包含重复预约，也可能包含空补行。'],
    ['regression', '回归验证，修复后再次检查原始故障和其他边界。'],
  ],
  summary:
    '先从 bookings 确认 3 笔有效预约。关联成员后产生 7 行，不能按展开的行数统计预约。保留 rooms，左连接有效预约与成员，分别统计不同预约编号和非空成员编号。各房间预约数之和还要与原始列表对齐。',
  tasks: [
    sql(
      'baseline',
      '建立列表基准',
      '从 bookings 单表查询全部有效预约，依次返回 id、room_code，按 id 升序。',
      'SELECT id, room_code FROM bookings ORDER BY id;',
      "SELECT id, room_code FROM bookings\nWHERE status = 'ACTIVE' ORDER BY id;",
      '先保证列表与报表采用相同状态。',
      '原样本的 101、102、103 均有效，104 已取消。',
      'ordered',
    ),
    sql(
      'expand',
      '复现报表行数',
      '仅列有效预约与实际成员的配对，每行返回预约 id、成员 user_id，不要求行序。',
      'SELECT b.id, b.owner_id FROM bookings b;',
      'SELECT b.id, m.user_id\n' + expanded + ';',
      '把明细展开，先不统计。',
      '原有 3 笔预约分别产生 3、2、2 行。发起人列无法代表所有成员。',
    ),
    incident(
      'diagnose',
      '根据证据提交根因',
      '核对两次查询的原样本结果和旧报表表达式。',
      [
        ['预约基准', '101、102、103，共 3 笔'],
        ['成员明细', '101 → 1, 2, 3\n102 → 2, 4\n103 → 1, 5'],
        ['旧报表', 'SELECT COUNT(*)\n' + expanded + ';\n结果为 7'],
      ],
      [
        '数量变大最直接的原因？',
        ['少了排序条件', '一笔预约匹配多个成员，COUNT(*) 数的是配对行', '房间有重名'],
        1,
        '相同预约编号在明细里出现多次。',
      ],
      '找出重复出现的键。',
      '101 → 3 行，102 → 2 行，103 → 2 行',
      '不要简单给整个查询加 DISTINCT。COUNT(*) 已经汇总成一行，去重应该作用于被计数的编号。',
    ),
    sql(
      'repair',
      '给出双指标修复结果',
      '返回全部房间 code、有效预约数、有效预约参会人次。按 code 升序。空房间两项为 0，无成员预约也计入笔数。',
      'SELECT r.code, COUNT(*), COUNT(m.user_id)\n' + report + '\nORDER BY r.code;',
      'SELECT r.code, COUNT(DISTINCT b.id), COUNT(m.user_id)\n' + report + '\nORDER BY r.code;',
      '分别考虑两个指标的统计单位。成员编号在不同预约中可以重复。',
      '原样本 A101 为 2 笔 5 人次，B202 为 1 笔 2 人次，其余均为 0。使用独立预聚合也可以得到相同结果。',
      'ordered',
    ),
    sql(
      'zero',
      '单独复测零预约房间',
      '只返回没有有效预约的房间 code，包含只有取消记录的房间，按 code 升序。',
      'SELECT code FROM rooms ORDER BY code;',
      "SELECT r.code FROM rooms r\nLEFT JOIN bookings b ON b.room_code = r.code AND b.status = 'ACTIVE'\nWHERE b.id IS NULL ORDER BY r.code;",
      '找出未匹配有效预约的左表记录，或使用 NOT EXISTS。',
      '没有预约与没有有效预约不同。不要以成员是否为空代替预约是否存在。',
      'ordered',
    ),
  ],
  quiz: [
    [
      '同一成员参加两场，参会人次如何计算？',
      ['用 COUNT(DISTINCT user_id) 计 1', '用 COUNT(user_id) 计 2', '不统计这个成员'],
      1,
      '人次关注每一次参会记录。',
    ],
    [
      '要让有预约但没成员的会议也计入笔数，应该怎么做？',
      ['对成员表内连接', '过滤掉空成员', '左连接成员，按不同预约编号计数'],
      2,
      '保留没有成员的预约，按预约主键统计。',
    ],
  ],
} satisfies Lesson
