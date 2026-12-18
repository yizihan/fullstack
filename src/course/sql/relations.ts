import type { Lesson } from '../../domain'
import { sql } from './helpers'
export default {
  id: 'relations',
  name: '表与主键',
  minutes: 18,
  file: 'rooms.sql',
  title: '从一条预约，找到它所在的会议室',
  scene: '预约详情只返回 room_code。两间房都叫“青松”，怎样让 Vue 页面显示正确的房间和容量？',
  theory:
    'JSON 可以嵌套对象，关系数据库把房间与预约分别存进表。每一行代表一条记录，每一列描述一个属性。先点右侧“表结构”和“表数据”看看编号如何对应。',
  js: 'rooms.find(r => r.code === "A101")',
  sql: "SELECT * FROM rooms WHERE code = 'A101';",
  reading: [
    'MySQL、SQLite 和 SQL 是什么关系？',
    'SQL 是 Structured Query Language，结构化查询语言。MySQL 是常见的数据库服务，SQLite 是嵌入式数据库。这里在浏览器内运行真实 SQLite，练习通用的查询语法。',
    '例如 {"id":101,"room":{"code":"A101","name":"青松"}}。若每笔预约都复制名称，改名时就要更新多处。只保存 room_code，展示时按键找到对应的房间。SELECT 后列出想取的列，FROM 指明来源，WHERE 用条件筛行。',
  ],
  terms: [
    ['SQL', 'Structured Query Language，结构化查询语言。'],
    ['PRIMARY KEY', '主键，唯一标识表中的一行。rooms 使用 code，bookings 使用 id。'],
    ['FOREIGN KEY', '外键，约束两张表之间的引用。bookings.room_code 指向 rooms.code。'],
    ['SELECT / FROM', '选择结果列 / 指定读取的表。星号 * 表示该来源的全部列。'],
    ['WHERE', '只保留判断为真的记录。SQL 比较相等用一个等号，文本常量用单引号。'],
    ['TEXT / INTEGER', '文本和整数。本库用整数 1 和 0 表示启用与停用。'],
  ],
  summary:
    '以 room_code 关联 rooms.code。编号稳定且唯一，展示名可能重复。SELECT 控制列，WHERE 控制行。先检查表的键，再写查询。SQLite 练习数据只在本地副本内。',
  tasks: [
    sql(
      'columns',
      '从房间表取两列',
      '查询所有房间。按顺序只返回编号 code 和名称 name，不要求行序。',
      'SELECT * FROM rooms;',
      'SELECT code, name FROM rooms;',
      '把星号换成字段列表，用英文逗号分隔。',
      '结果每行仍对应一间房，减少列不会减少房间数。',
    ),
    sql(
      'lookup',
      '找到 101 号预约的引用',
      '从 bookings 查询 id 为 101 的预约，只返回 room_code。',
      'SELECT room_code FROM bookings;',
      'SELECT room_code FROM bookings WHERE id = 101;',
      '预约编号是整数。把 WHERE 条件放在表名后。',
      'room_code 是外键。一次预约存一个房间编号，每个房间可以对应多次预约。',
    ),
    sql(
      'resolve',
      '由预约定位实际房间',
      '一次查询返回预约 101 对应房间的 code、name、capacity。即使预约改到别的房间也要正确。',
      "SELECT code, name, capacity\nFROM rooms WHERE name = '青松';",
      'SELECT code, name, capacity\nFROM rooms\nWHERE code = (SELECT room_code FROM bookings WHERE id = 101);',
      '把上一步只返回一个值的 SELECT 放入括号，作为 code 的比较值。也可用 JOIN。',
      '这是标量子查询，内层按主键最多找到一行。用名称会找到两间青松，写死编号也跟不上预约变更。',
    ),
  ],
  quiz: [
    [
      '房间改名后，预约中最适合保留什么？',
      ['名称', '稳定的房间编号', '列表下标'],
      1,
      '编号是主键，名称可变，下标还会随排序改变。',
    ],
    [
      '只想去掉结果中的容量列，应修改哪里？',
      ['WHERE 条件', '删除房间记录', 'SELECT 的字段列表'],
      2,
      '选择哪些列与保留哪些行是两个独立问题。',
    ],
  ],
} satisfies Lesson
