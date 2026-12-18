import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '从调用点读参数与返回值',
    'fits(3, 8) 会依次把 3 绑定到 people、8 绑定到 capacity。方法里的变量只在本次调用中使用。boolean 表示调用方收到一个判断结果，可以直接传给 if。',
    '把输入分成无效、刚好合适、超过限制三类，再写判断。若先用 if 拒绝非法输入，后面只需判断上界。把方法单独提取出来后，列表和提交预检就能复用它。',
  ],
  id: 'methods',
  name: '方法与分支',
  file: 'Capacity.java',
  minutes: 18,
  title: '8 人能订 8 人间吗？',
  scene: '预约表单允许满员，但后端总把最后一个座位留空。把容量校验整理成可复用的方法。',
  theory:
    'Java 方法声明参数类型和返回类型。调用时按位置传值，参数同为 int 时即使传反也能通过类型检查。return 交回结果并结束当前方法。',
  js: 'const fits = (n, cap) => n > 0 && n <= cap',
  java: 'static boolean fits(int people, int capacity) { … }',
  terms: [
    ['static', '静态方法属于类，可不创建实例直接调用。'],
    ['boolean', '布尔类型，只有 true 或 false，不使用 0、1 代替。'],
    ['return', '把结果交给调用者，结束当前方法。'],
    ['if', '条件成立才执行分支。Java 条件必须是布尔表达式。'],
  ],
  summary:
    '明确参数含义，再列成立与不成立的边界。人数必须为正且不超过容量。用 0、7、8、9 检查 8 人间，并用不同数值验证传参顺序。',
  tasks: [
    e(
      'bad',
      '先拒绝非法人数',
      '仅当人数小于等于 0 时进入提前返回的分支。',
      'if (§) { return false; }',
      'people < 0',
      'people <= 0',
      '想想没有参会人时能否创建。',
      '提前返回把错误路径和正常路径分开。条件为真表示拒绝。',
      [
        [{ people: 0 }, true],
        [{ people: -2 }, true],
        [{ people: 1 }, false],
      ],
    ),
    e(
      'fits',
      '写出完整容量规则',
      '独立实现 fits。既要拒绝无效人数，也要允许恰好满员。',
      'static boolean fits(int people, int capacity) {\n    return §;\n}',
      'people < capacity',
      'people > 0 && people <= capacity',
      '返回布尔表达式，两个条件同时成立才可预约。',
      '<= 保留等于边界。返回 "false" 就变成字符串了。',
      [0, 7, 8, 9].map((people) => [{ people, capacity: 8 }, people === 7 || people === 8]),
    ),
    incident(
      'args',
      '追查错误调用',
      '查看声明和现场，找出为何 3 人被 8 人间拒绝。',
      [
        ['方法声明', 'fits(int people, int capacity)'],
        ['调用现场', 'int count = 3, seats = 8;\nfits(seats, count) → false'],
      ],
      [
        '应该怎样调用？',
        ['fits(seats, count)', 'fits(count, seats)', 'fits(count, count)'],
        1,
        '第一个位置是人数，第二个才是容量。',
      ],
      '把实参按顺序填到声明中。',
      'fits(count, seats)',
      '两个参数类型一样，编译器无法知道你混淆了业务含义。',
    ),
  ],
  quiz: [
    ['boolean 方法应返回哪项？', ['"true"', '1', 'true'], 2, 'Java 不会把字符串或数字当成 boolean。'],
    [
      '只用人数等于容量的用例，可能漏掉什么？',
      ['参数颠倒', '分号缺失', '拼写错误'],
      0,
      '相同的值互换后看不出区别。',
    ],
  ],
} satisfies Lesson
