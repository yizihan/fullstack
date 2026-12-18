import type { Lesson, Sample } from '../domain'
import { exercise as e, incident } from './helpers'
import { collection, memberCases } from './members'

const requests: Sample[] = [
  [
    { room: 'A101', capacity: 3, host: 'U1', invited: 'U1,U2,U2,U3', start: 600, end: 660 },
    '可预约',
    '相邻可约，取消的记录不占用。',
  ],
  [
    { room: 'A101', capacity: 3, host: 'U1', invited: 'U2', start: 599, end: 630 },
    '时段冲突',
    '09:59 已经重叠。',
  ],
  [{ room: 'B202', capacity: 3, host: 'U1', invited: 'U2', start: 599, end: 630 }, '可预约', '不同房间。'],
  [{ room: 'A101', capacity: 3, host: 'U1', invited: '', start: 660, end: 660 }, '时段无效'],
  [{ room: 'A101', capacity: 3, host: 'U1', invited: 'U2,U3,U4', start: 570, end: 600 }, '人数超限'],
  [
    { room: 'A101', capacity: 3, host: 'U1', invited: '', start: 480, end: 540 },
    '可预约',
    '在已约开始时结束。',
  ],
  [{ room: 'A101', capacity: 3, host: 'U1', invited: '', start: 570, end: 585 }, '时段冲突'],
  [{ room: 'A101', capacity: 3, host: 'U1', invited: '', start: 640, end: 650 }, '可预约', '已取消。'],
]
export default {
  reading: [
    '如何设计一组能证明修复有效的测试？',
    '固定房间、发起人和原始预约，每次只改变一个条件。把开始从 10:00 调到 09:59，再单独换成 B202，你应该能解释两个判定为什么不同。',
    '再构造同时超员和冲突的请求，确认哪个错误应先返回。即使这些单次预检都正确，两个请求仍可能读取相同的空闲快照。后续写入阶段还要重新检查。',
  ],
  id: 'booking',
  name: '综合实战',
  minutes: 35,
  file: 'BookingCheck.java',
  title: '实战 · 这笔预约为什么被拒绝？',
  scene: 'A101 明明有空，预检却报人数超限。自行查证、修复，再复测另一间会议室和取消记录。',
  theory:
    '检查顺序是时段合法性、唯一成员人数、有效记录冲突。前两步代码会参与最终回归。样本使用当天分钟数，A101 与 B202 各容纳 3 人。',
  js: 'const busy = bookings.some(conflicts)',
  java: 'boolean busy = bookings.stream().anyMatch(conflicts);',
  terms: [
    ['anyMatch', '只要有一条记录满足条件就返回 true。'],
    ['active', '预约仍然有效，取消后为 false。'],
    ['sameRoom', '记录属于当前房间。'],
    ['precheck', '预检，根据当前快照提前发现问题，并发提交仍需在写入时保护。'],
  ],
  summary:
    '先排除倒置或零时长，按唯一编号计数，再过滤房间和取消状态，最后比较两个时段。预检只看某一时刻的快照。两个同时到达的请求都可能通过，后续还需数据库事务与并发控制。',
  tasks: [
    incident(
      'root',
      '收集证据并定位根因',
      '任意顺序核对四份记录，解释当前请求最早返回的错误。',
      [
        ['预约请求', 'A101，10:00 至 11:00，发起人 U1'],
        ['成员列表', '邀请 U1、U2、U2、U3，旧代码计算 1 + 4 = 5'],
        ['房间信息', 'A101 可容纳 3 人，启用中'],
        ['已有预约', 'A101 / 09:00 至 10:00 有效\nA101 / 10:30 至 11:00 已取消'],
      ],
      [
        '哪项能解释这次人数超限？',
        ['相邻时段冲突', '按邀请条数而非唯一编号计数', '容量不足，需要换房'],
        1,
        '实际只有 U1、U2、U3 三人。',
      ],
      '对比记录数与不同编号的数量。',
      '1 + invited.size()',
      '旧规则重复计算发起人和 U2。修复还要兼顾空名单。',
    ),
    e(
      'valid',
      '建立时段前置检查',
      '只接受有效起止顺序，start 和 end 是当天分钟数。',
      'boolean valid = §;',
      'true',
      'start < end',
      '检查零时长。',
      '输入无效时直接结束，避免误报冲突。',
      [
        [{ start: 600, end: 600 }, false],
        [{ start: 600, end: 570 }, false],
        [{ start: 599, end: 600 }, true],
      ],
    ),
    e(
      'members',
      '重建成员名单',
      '替换 new 后的集合类型，保证按唯一编号计数和原始顺序。',
      collection,
      'ArrayList<String>',
      'LinkedHashSet<String>',
      '比较三种集合实现的顺序和去重特性。',
      '使用首次插入顺序，发起人也参与去重。',
      memberCases,
      'members',
    ),
    e(
      'regress',
      '实现冲突判断并回归',
      '写出单条记录的占用条件。变量为 sameRoom、active、start、end、bookedStart、bookedEnd。模型先用前两步答案验证时段和人数，再逐条查冲突。',
      '// A101 540–600 有效，630–660 已取消\nboolean conflicts = §;',
      'start <= bookedEnd && bookedStart <= end',
      'sameRoom && active && start < bookedEnd && bookedStart < end',
      '先考虑记录是否参与，再处理两个方向的相邻。',
      '这组回归覆盖不同房间、相邻、包含、取消、超员和零时长。只校验前端日历无法防止并发冲突。',
      requests,
      'booking',
    ),
  ],
  quiz: [
    [
      '两次预检都通过说明什么？',
      ['可以保证两笔都成功', '两次查询时都未发现冲突', '一定是时间判断写错了'],
      1,
      '预检和写入之间仍有时间差。',
    ],
    [
      '超员又冲突时，本章约定优先返回？',
      ['人数超限', '时段冲突', '可预约'],
      0,
      '合法时段通过后先查容量。确定优先级可使错误反馈一致。',
    ],
  ],
} satisfies Lesson
