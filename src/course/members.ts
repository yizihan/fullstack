import type { Lesson, Sample } from '../domain'
import { exercise as e, incident } from './helpers'
export const memberCases: Sample[] = [
  [{ host: 'U2', invited: 'U3,U2,U1,U3' }, 'U2,U3,U1'],
  [{ host: 'U1', invited: '' }, 'U1'],
  [{ host: 'U1', invited: 'U1,U1' }, 'U1'],
]
export const collection =
  'Collection<String> ids = new §();\nids.add(host);\nfor (String id : invited) {\n    ids.add(id);\n}'
export default {
  reading: [
    '集合为什么选编号去重？',
    '成员显示名可能相同，同一成员也可能改名。使用稳定的用户编号作为唯一标识，可以避免丢掉同名同事。每次 add 都尝试加入一个编号，重复编号不会让 Set 变大。',
    '增强 for 的冒号右侧是要遍历的容器，左侧是本轮取到的元素。用具体的 U1、U2 逐步写出每次添加后的名单，就能区分“遍历次数”和“唯一人数”。',
  ],
  id: 'members',
  name: '集合与遍历',
  minutes: 20,
  file: 'Members.java',
  title: '明明只有三个人，为什么显示满员？',
  scene: '发起人也在邀请列表里，同一成员还被选了两次。预约人数要按编号去重，并保持首次邀请的顺序。',
  theory:
    'List 保留顺序和重复项。Set 只保留唯一元素，具体顺序由实现决定。增强 for 每次取出一个成员，类似 JS 的 for…of。下方用逗号分隔编号，空文本表示空邀请列表。',
  js: 'const ids = [...new Set([host, ...invited])]',
  java: 'for (String id : invited) { ids.add(id); }',
  terms: [
    ['List', '列表，允许重复元素。ArrayList 是常用实现。'],
    ['Set', '不重复的集合。HashSet 不承诺迭代顺序。'],
    ['LinkedHashSet', '按插入顺序遍历的集合。重复 add 已有编号不会增加人数。'],
    ['size', '集合元素数量。size() 是方法，和数组的 length 属性不同。'],
  ],
  summary:
    '先加入发起人，再遍历邀请列表加入 LinkedHashSet。按唯一编号计数，不能只比较昵称。空邀请情况下发起人仍占一个座位。',
  tasks: [
    incident(
      'loop',
      '追踪增强 for',
      '先读循环，算出未经去重的元素数。',
      [
        ['初始名单', 'host = U1，invited = [U1, U2, U2]'],
        [
          '容器',
          'List<String> ids = new ArrayList<>();\nids.add(host);\nfor (String id : invited) ids.add(id);',
        ],
      ],
      ['此时 ids.size() 是多少？', ['2', '3', '4'], 2, 'ArrayList 接受每一次添加。'],
      '算上循环前那一次 add。',
      '[U1, U1, U2, U2]',
      '遍历不会自动去重，容器决定重复元素如何处理。',
    ),
    e(
      'unique',
      '替换集合实现',
      '在 new 后填具体集合类型和元素类型。保证去重与首次顺序。',
      '' + collection,
      'ArrayList<String>',
      'LinkedHashSet<String>',
      '候选为 ArrayList、HashSet、LinkedHashSet。',
      '先加入发起人可以覆盖空邀请场景。尖括号指定成员是字符串编号。',
      memberCases,
      'members',
    ),
    e(
      'remaining',
      '按去重人数判断',
      'unique 是去重后的数量。判断剩余座位是否至少能再邀请一人。',
      'boolean canInvite = §;',
      'unique <= capacity',
      'unique < capacity',
      '恰好满员时不能再加人。',
      '允许当前预约和允许新增一人相差一个等号。',
      [
        [{ capacity: 3, unique: 3 }, false],
        [{ capacity: 3, unique: 2 }, true],
        [{ capacity: 2, unique: 3 }, false],
      ],
    ),
  ],
  quiz: [
    ['发起人 U1，邀请 U2、U1、U2，人数为？', ['2', '3', '4'], 0, '成员编号只有两种。'],
    [
      '要求同时去重和首次顺序，应选？',
      ['ArrayList', 'LinkedHashSet', 'HashSet'],
      1,
      'HashSet 不保证遍历顺序，ArrayList 不去重。',
    ],
  ],
} satisfies Lesson
