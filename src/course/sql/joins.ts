import type { Lesson } from '../../domain'
import { sql } from './helpers'
const join = 'FROM bookings b\nJOIN rooms r ON r.code = b.room_code'
const left = 'SELECT r.code, b.id\nFROM rooms r LEFT JOIN bookings b\n  ON r.code = b.room_code'
export default {
  id: 'joins',
  name: '关联查询',
  minutes: 24,
  file: 'details.sql',
  title: '没人预订的会议室，为什么从列表消失了？',
  scene: '详情页需要房间名和预约人，管理页还要看到没有有效预约的房间。同一批数据要用两种关联方式。',
  theory:
    'JOIN 通过 ON 连接满足条件的行。INNER JOIN 只保留匹配项。LEFT JOIN 还会保留左表未匹配的行，右侧列用 NULL 补齐。',
  js: 'rooms.flatMap(r => matches(r))',
  sql: 'FROM rooms r JOIN bookings b ON b.room_code = r.code',
  reading: [
    '先确定结果里的一行代表什么',
    '从预约出发，按房间编号和发起人编号各连接一个对象，一行仍代表一笔预约。从房间出发连接预约，一间房有多笔预约时就会出现多行。',
    "在 LEFT JOIN 后用 WHERE b.status = 'ACTIVE' 会过滤掉未匹配行，因为这些行的状态是 NULL。把右表的限制放进 ON，才能同时保留从未被约以及只有取消记录的房间。",
  ],
  terms: [
    ['JOIN / INNER JOIN', '内连接，只返回两侧都匹配的行。'],
    ['ON', '连接条件，描述哪些记录可以配对。'],
    ['LEFT JOIN', '左外连接，至少保留左侧的每一条记录。'],
    ['alias', '别名。rooms r 中 r 是临时短名，r.code 可明确列的来源。'],
    ['NULL', '缺失或未知，外连接中也可能表示没有匹配项。'],
  ],
  summary:
    '详情用 bookings 联 rooms 和 users。需要全量房间时把 rooms 放在左侧，状态条件放进 ON。分别验证多预约、无预约和只有取消的房间。',
  tasks: [
    sql(
      'room',
      '给预约补上房间名',
      '查询所有预约，包括取消记录。依次返回预约 id 和房间 name。',
      'SELECT id, room_code FROM bookings;',
      'SELECT b.id, r.name\n' + join + ';',
      '连接 rooms.code 与 bookings.room_code，使用 b、r 标注来源。',
      '不要按房间名关联，重名会产生错误配对。',
    ),
    sql(
      'owner',
      '显示预约发起人',
      '只查 ACTIVE 预约。依次输出预约 id、房间 name、发起人 name。',
      'SELECT b.id, r.name, b.owner_id\n' + join + ';',
      'SELECT b.id, r.name AS room, u.name AS owner\n' +
        join +
        "\nJOIN users u ON u.id = b.owner_id\nWHERE b.status = 'ACTIVE';",
      '再连接 users.id 与 b.owner_id。两列都叫 name，可以用 AS 区分。',
      '发起人来自 owner_id，不等同于预约的全部参会成员。',
    ),
    sql(
      'empty',
      '找回没有有效预约的房间',
      '列出所有房间的 code 和对应的有效预约 id。一间房可出现多次，无有效预约时 id 保留为 NULL。',
      left + "\nWHERE b.status = 'ACTIVE';",
      left + " AND b.status = 'ACTIVE';",
      '把状态限制移动到 ON 里面。注意 C303 只有一笔已取消记录。',
      '未匹配项要保留。只在 WHERE 补 OR b.id IS NULL 仍可能漏掉只有取消记录的房间。',
    ),
  ],
  quiz: [
    ['一间房匹配到 3 笔预约，普通关联有几行？', ['1', '2', '3'], 2, '每个有效配对都会产生一行。'],
    [
      '要求保留所有房间，哪张表放在 LEFT JOIN 左边？',
      ['rooms', 'bookings', 'users'],
      0,
      '左表每一行都应至少出现一次。',
    ],
  ],
} satisfies Lesson
