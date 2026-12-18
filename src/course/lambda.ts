import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '区分“是否保留”和“谁排在前面”',
    '筛选条件只看一个元素，返回 true 或 false。比较器要比较两个元素，结果的正负决定顺序。comparingInt 让你只指定提取哪个整数，再由比较器处理大小。',
    '考虑 B:4 和 A:4。若只看容量，两者并列，输入顺序会影响结果。用编号作为次级排序键，推荐列表在多次刷新和分页时才有确定的顺序。',
  ],
  id: 'lambda',
  name: 'Lambda',
  file: 'Recommend.java',
  minutes: 22,
  title: '推荐列表每次刷新都换顺序',
  scene: '只推荐满足人数的启用房间，按容量从小到大展示，同容量时按编号排序。A:4 表示 4 人间 A。',
  theory:
    'JS 箭头函数用 =>，Java Lambda 用 ->，需要目标函数式接口。Predicate 返回是否保留，Comparator 定义谁排在前面。排序条件不足时，同容量记录的相对顺序会依赖输入。',
  js: 'rooms.filter(r => r.enabled && r.capacity >= n)',
  java: 'Predicate<Room> keep = r -> r.enabled() && r.capacity() >= n;',
  terms: [
    ['Lambda', '以参数和函数体描述行为的表达式。函数式接口有一个抽象方法。'],
    ['Predicate', '判断条件，test 接收元素并返回 boolean。'],
    ['Comparator', '比较器，compare 结果为负、零、正分别表示排前、同序、排后。'],
    ['::', '方法引用。Room::id 在此等效于 r -> r.id()。'],
    ['thenComparing', '第一排序键相同时继续比较下一个键。'],
  ],
  summary:
    '筛选决定去留，排序决定次序。先按 capacity 升序，再以唯一 id 破除并列。打乱输入顺序，确认结果仍一致。',
  tasks: [
    e(
      'keep',
      '填写 Lambda 的判断体',
      '给定容量 capacity、启用状态 enabled 和需求 n。只补箭头右侧。',
      'Predicate<Integer> keep = capacity -> §;',
      'capacity > n',
      'enabled && capacity >= n',
      'enabled、n 是外围不会变化的变量。',
      '参数是单个容量，结果是 boolean。满足容量但停用时也要排除。',
      [
        [{ capacity: 4, n: 4, enabled: true }, true],
        [{ capacity: 8, n: 4, enabled: false }, false],
        [{ capacity: 3, n: 4, enabled: true }, false],
      ],
    ),
    e(
      'sort',
      '为并列项补充排序键',
      '给定 Room::capacity 和 Room::id，先按容量排，再按编号升序。结果展示编号。',
      'Comparator<Room> order =\n    §;',
      'Comparator.comparingInt(Room::capacity)',
      'Comparator.comparingInt(Room::capacity).thenComparing(Room::id)',
      '用 thenComparing 串联第二个方法引用。',
      '第一项提取整数容量，第二项在容量相等时比较编号。',
      [
        [{ rooms: 'B:4,A:4,C:2' }, 'C,A,B'],
        [{ rooms: 'C:2,A:4,B:4' }, 'C,A,B'],
        [{ rooms: 'A:8,C:4,B:6' }, 'C,B,A'],
      ],
      'sort',
    ),
    incident(
      'diagnose',
      '定位翻页漂移',
      '两页列表由不同次请求生成。查看两次排序输入。',
      [
        ['第一次', 'B:4, A:4, C:8 → B, A, C'],
        ['第二次', 'A:4, B:4, C:8 → A, B, C'],
      ],
      [
        '如果每页一项，只按容量排序有什么风险？',
        ['容量被修改', '第一页和第二页都出现 B', '会抛出异常'],
        1,
        '第一次第一页是 B，第二次第二页也是 B。',
      ],
      '检查同一容量的两项。',
      'thenComparing(Room::id)',
      '需要能区分并列项的键。数据库分页也需要明确排序。',
    ),
  ],
  quiz: [
    ['Predicate 检查结果是什么？', ['boolean', 'Room', '任意字符串'], 0, '判断元素是否满足条件。'],
    [
      'Room::id 对应哪种 Lambda？',
      ['r => r.id', 'r -> r.id()', 'r -> true'],
      1,
      '在此比较器里，输入房间实例并调用 id 方法。',
    ],
  ],
} satisfies Lesson
