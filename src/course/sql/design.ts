import type { Lesson } from '../../domain'
import { incident } from '../helpers'
import { sql } from './helpers'
export default {
  id: 'design',
  name: '表结构设计',
  minutes: 32,
  file: 'members.sql',
  title: '一场会议有多人，一个人也能参加多场',
  scene: '原来把成员编号拼成逗号串，重复邀请和离职用户都难处理。现在把邀请记录拆成独立的成员关系表。',
  theory:
    '预约与用户是多对多关系。关联表每行只记录一个预约编号和一个用户编号。组合要唯一，单个编号可以重复。建表步骤已移除旧关联表，让你独立设计。',
  js: 'members.add(bookingId + ":" + userId)',
  sql: 'PRIMARY KEY (booking_id, user_id)',
  reading: [
    '主键、外键与业务校验各管什么？',
    '联合主键要求两个值的组合唯一。两个外键分别要求父记录存在。列上显式写 NOT NULL，明确禁止缺一半的关系。姓名仍从 users 查询，避免用户改名时要同步修改成员记录。',
    '本库已为每个连接开启 SQLite 外键检查。SQLite 的普通联合主键不要依赖隐式非空。迁移到 MySQL 时需重新核对引擎、字段类型和约束定义。房间容量和时段冲突仍需要额外业务逻辑。',
  ],
  terms: [
    ['CREATE TABLE', '创建表。括号里写列定义和表级约束。'],
    ['NOT NULL', '禁止列值缺失。'],
    ['REFERENCES', '指定外键指向的父表及目标列。'],
    ['PRIMARY KEY', '主键。多个字段共同作为主键时，组合必须唯一。'],
    ['UNIQUE', '唯一约束。这里联合主键已经保证一场会议内同一个人只出现一次。'],
  ],
  summary:
    '通过 booking_members 连接 bookings 和 users。键是 (booking_id, user_id)，两列都必须非空并各自有外键。用合法多对多、重复组合和两类孤立引用测试约束。',
  tasks: [
    sql(
      'parents',
      '确认父记录存在',
      '建表前确认 101 号预约和 4 号用户都存在。查询一行，两列依次为预约 id、用户 id。可用 CROSS JOIN。',
      'SELECT b.id, u.id FROM bookings b CROSS JOIN users u;',
      'SELECT b.id, u.id\nFROM bookings b CROSS JOIN users u\nWHERE b.id = 101 AND u.id = 4;',
      'CROSS JOIN 生成所有可能配对。这里只验证一对主键是否存在，不代表已经参会。',
      '先核对父表字段。用户和预约的标识都是 INTEGER。',
      'rows',
      'design',
    ),
    sql(
      'create',
      '设计成员关联表',
      '创建 booking_members，仅含 booking_id、user_id 两个 INTEGER NOT NULL 列。分别引用 bookings(id)、users(id)，两列组成联合主键。',
      'CREATE TABLE booking_members (\n  booking_id INTEGER,\n  user_id INTEGER\n);',
      'CREATE TABLE booking_members (\n  booking_id INTEGER NOT NULL REFERENCES bookings(id),\n  user_id INTEGER NOT NULL REFERENCES users(id),\n  PRIMARY KEY (booking_id, user_id)\n);',
      '先在两列后分别声明 REFERENCES，再将两个字段放在同一个 PRIMARY KEY 子句中。',
      '检查会实际尝试写入同场不同成员、同人不同会议，再验证重复成员和孤立引用都被拒绝。',
      'schema',
      'design',
    ),
    sql(
      'valid',
      '加入跨会议成员',
      '本步已预置完整的成员表。用户 4 已参加预约 102，现在也要参加 101。只新增这一对关系。',
      'INSERT INTO booking_members (booking_id, user_id) VALUES (102, 4);',
      'INSERT INTO booking_members (booking_id, user_id)\nVALUES (101, 4);',
      '一行表示一对关系。可先在试验库重复运行，观察第二次的错误。',
      '同一个用户可以参加多场会议。联合主键限制的是组合，不是 user_id 单列。',
      'insert',
    ),
    incident(
      'review',
      '区分两类约束错误',
      '查看同一张表的两次失败写入，判断哪类异常可以提示“已参加”。',
      [
        [
          '重复写入',
          '(101, 1) 已存在。再插入该组合 → UNIQUE constraint failed: booking_members.booking_id, booking_members.user_id',
        ],
        ['孤立成员', '(101, 999) → FOREIGN KEY constraint failed。用户表里没有 999。'],
      ],
      [
        '哪一种才表示同一成员已在该预约中？',
        ['只有第一次', '只有第二次', '两次都表示重复'],
        0,
        '第二次失败的原因是父记录不存在。',
      ],
      '对照失败信息里的 UNIQUE 和 FOREIGN KEY。',
      'INSERT INTO booking_members VALUES (101, 1);',
      '数据库能挡住重复关系和孤立引用，但无法单靠这两个键判断会议是否超员。',
    ),
  ],
  quiz: [
    [
      '给 user_id 单独加 UNIQUE 会导致什么？',
      ['一场会议只能有一个人', '同一人不能参加多场会议', '表允许孤立记录'],
      1,
      '用户编号可出现在多行，只有编号组合必须唯一。',
    ],
    [
      '哪项没有由本章约束直接保证？',
      ['预约存在', '成员不重复', '人数不超过容量'],
      2,
      '容量需要额外校验和并发控制。',
    ],
  ],
} satisfies Lesson
