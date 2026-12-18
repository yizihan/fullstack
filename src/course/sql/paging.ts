import type { Lesson } from '../../domain'
import { sql } from './helpers'
const base = 'SELECT code, capacity FROM rooms\nWHERE enabled = 1 AND capacity >= 8'
const ordered = base + '\nORDER BY capacity ASC, code ASC'
export default {
  id: 'paging',
  name: '筛选与分页',
  minutes: 22,
  file: 'available.sql',
  title: '为什么翻到第二页，又看到了同一间房？',
  scene: '8 人开会，列表只应显示启用且坐得下的房间。产品要求优先推荐刚好够用的，每页两间。',
  theory:
    '先用 WHERE 筛出符合条件的行，再用 ORDER BY 明确排列顺序，最后取出当前页。容量相同时加上唯一的房间编号，防止同一批数据的分页顺序不稳定。',
  js: 'sorted.slice(2, 4)',
  sql: 'ORDER BY capacity, code LIMIT 2 OFFSET 2',
  reading: [
    'LIMIT 和 OFFSET 如何对应前端页码？',
    '页码从 1 开始，偏移量从 0 开始。每页 size 条，第 page 页跳过 (page - 1) × size 条。LIMIT 2 OFFSET 2 表示跳过两条，再取两条。',
    '排序键相同的行没有确定的先后顺序。编号是唯一的次排序键。同样的数据能稳定翻页，但翻页期间有新增或删除时，偏移分页仍可能发生重复或漏项。',
  ],
  terms: [
    ['AND', '两个条件都满足。enabled = 1 代表房间启用。'],
    ['ORDER BY', '按列排列，前面的键优先，值相同才比较后面的键。'],
    ['ASC / DESC', 'ascending 升序、descending 降序。默认 ASC。'],
    ['LIMIT', '最多返回的记录数。'],
    ['OFFSET', '从结果开头跳过的行数，不是页码。'],
  ],
  summary:
    'WHERE enabled = 1 AND capacity >= 8 包含刚好满员的房间。ORDER BY capacity, code 保证同容量时顺序确定。先验证完整顺序，再用 LIMIT 和 OFFSET 切页。',
  tasks: [
    sql(
      'filter',
      '筛出可用会议室',
      '查询启用且容量至少为 8 的房间，依次返回 code、capacity，不要求行序。',
      'SELECT code, capacity FROM rooms\nWHERE capacity > 8;',
      base + ';',
      '再加一项启用条件，注意恰好 8 人。',
      'D404 虽够大却已停用，容量等于 8 的房间应保留。',
    ),
    sql(
      'order',
      '解决同容量并列',
      '沿用上一步条件和两列。容量升序，并列时按编号升序。',
      base + '\nORDER BY capacity;',
      ordered + ';',
      'ORDER BY 后可写多个字段，各自指定方向。',
      '输入故意把 C303 放在 A101 前。只比较容量不能保证编号升序。',
      'ordered',
    ),
    sql(
      'first',
      '获取推荐首页',
      '仍按容量和编号升序，取符合条件的前两条，返回 code、capacity。',
      ordered + ';',
      ordered + '\nLIMIT 2;',
      '在排序后限制返回条数。',
      '首页偏移量是 0，OFFSET 0 可以省略。',
      'ordered',
    ),
    sql(
      'second',
      '切到第二页',
      '每页两条。按相同筛选和排序规则取第 2 页的 code、capacity。',
      ordered + '\nLIMIT 2 OFFSET 1;',
      ordered + '\nLIMIT 2 OFFSET 2;',
      '先算跳过几行，再确定返回几行。',
      '当前样本第二页是 E505 和 F606。新增房间后应根据排序重新切片。',
      'ordered',
    ),
  ],
  quiz: [
    ['每页 10 条，第 4 页应使用哪个 OFFSET？', ['4', '30', '40'], 1, '前三页一共有 30 条。'],
    [
      'ORDER BY capacity 后增加 code 有什么用？',
      ['避免同容量时顺序不确定', '防止房间被删除', '让容量变大'],
      0,
      '唯一键能区分排序并列的记录。',
    ],
  ],
} satisfies Lesson
