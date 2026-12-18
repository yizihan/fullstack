import type { Lesson } from '../../domain'
import { incident } from '../helpers'
import { method } from '../../engines/engineering/junit'

const test =
  'void checksCapacity(int people, int capacity, boolean expected) {\n  assertEquals(expected, BookingRules.fits(people, capacity));\n}'
export default {
  id: 'junit',
  name: '参数化测试',
  minutes: 30,
  file: 'BookingRulesTest.java',
  title: '先让测试失败，再修复满员预约',
  scene: '8 人预约 8 人间被拒绝，旧测试却全通过。给第 03 章的容量规则补上参数化测试，并用相同输入验证修复。',
  theory:
    'JUnit Jupiter 的参数化测试用同一段断言跑多组输入，类似前端的 test.each。每组都要有独立于被测代码的期望值。正人数且不超过容量才允许预约。',
  js: 'test.each([[8, 8, true]])',
  java: '@ParameterizedTest  @CsvSource({ "8, 8, true" })',
  reading: [
    '如何证明测试能发现这个缺陷？',
    '先固定需求，再编写会在旧实现上失败的断言。若照抄出错代码去算期望值，测试和代码会一起犯错。失败后要区分断言不符和测试本身无法运行。',
    '本章假定依赖与导入已经就绪。@CsvSource 的每组文本依次映射为 people、capacity、expected。教学模型检查断言结构，解析整数和布尔值，使用已有表达式引擎对比结果。真实工程仍需通过 mvn test 运行 JUnit。',
  ],
  terms: [
    ['JUnit Jupiter', 'JUnit 5 的测试编程模型与执行引擎。此处使用 5.11.4 课程样本。'],
    ['@ParameterizedTest', '参数化测试，让同一个测试方法接受多组参数。'],
    [
      '@CsvSource',
      'CSV 即 Comma-Separated Values，逗号分隔值。这里只练习双引号包住的整数、整数、布尔值三元组。',
    ],
    ['assertEquals', '相等断言。本题先写 expected 期望值，再写 actual 实际结果。'],
    ['regression test', '回归测试，修复后重新检查原始失败和其他边界。'],
  ],
  summary:
    '用相同的参数顺序调用生产方法。覆盖零人、未满、满员和超员。旧代码必须在正确的满员预期上失败。修复后复用原样本，再变更容量和人数检查是否写死了数据。',
  tasks: [
    {
      kind: 'engineering',
      id: 'assert',
      rule: 'assertion',
      file: 'BookingRulesTest.java',
      language: 'java',
      title: '连接期望与实际结果',
      goal: '只写一条 assertEquals 语句。用参数 expected 作期望，实际值来自 BookingRules.fits，按方法声明传参。',
      starter: 'assertEquals(expected, BookingRules.fits(capacity, people));',
      example: 'assertEquals(expected, BookingRules.fits(people, capacity));',
      hint: '检查两个 int 的业务含义，尤其注意先后顺序。',
      note: '人数和容量类型一样，传反时编译器很难帮你发现。测试应直接调用要验证的生产方法。',
      material: [
        '生产方法与测试参数',
        method + '\n\nvoid checksCapacity(int people, int capacity, boolean expected) {\n  // 在此断言\n}',
      ],
    },
    {
      kind: 'engineering',
      id: 'csv',
      rule: 'csv',
      file: 'BookingRulesTest.java',
      language: 'java',
      title: '写出能暴露缺陷的参数组',
      goal: '只编辑 @CsvSource。覆盖零人、正数未满、恰好满员和超员，容量必须为正。检查通过的条件是期望都正确，且旧实现确实有失败。',
      starter: '@CsvSource({ "7, 8, true", "9, 8, false" })',
      example: '@CsvSource({\n  "0, 8, false", "7, 8, true",\n  "8, 8, true", "9, 8, false"\n})',
      hint: '每组双引号内按“人数, 容量, 期望”填写。可以用另一间房的容量。',
      note: '正确测试在旧实现上出现失败正是本步目标。提交的这些参数会用于最后的复测。',
      material: ['旧实现与固定测试方法', method + '\n\n@ParameterizedTest\n// 填写 @CsvSource\n' + test],
    },
    incident(
      'failure',
      '定位第一次断言失败',
      '下面是原始投诉对应的独立报告样本。确认要修改哪里。',
      [
        ['失败报告 · 教学回放', 'checksCapacity(8, 8, true)\nexpected: <true> but was: <false>'],
        ['产品约定', '人数必须大于 0，恰好满员允许预约。'],
        ['当前代码', method],
      ],
      [
        '哪一项解释了失败？',
        ['参数化测试没有运行', '上界使用了严格小于，漏掉了等于', '应将满员期望改为 false'],
        1,
        '报告中有实际结果，说明样本已经执行。错误发生在上界。',
      ],
      '把 8 同时代入 people 和 capacity。',
      '8 > 0 && 8 < 8  // false',
      '应修正生产规则，保留正确的期望值。',
    ),
    {
      kind: 'engineering',
      id: 'fix',
      rule: 'repair',
      file: 'BookingRules.java',
      language: 'java',
      title: '修正条件并重跑原参数',
      goal: '只写完整 return 语句。用已通过的参数组和附加边界复测，不允许硬编码 8 人间。',
      starter: 'return people > 0 && people < capacity;',
      example: 'return people > 0 && people <= capacity;',
      hint: '下界保持严格大于零，上界包含等于。也可以写成等价的反向比较。',
      note: '同一组参数经历了失败和通过。保留这组数据作为后续修改的回归保护。',
      material: ['待修复方法与已提交参数', method],
    },
  ],
  quiz: [
    [
      '为什么修复前要看到预期内的失败？',
      ['证明测试能捕获这个缺陷', '证明任何失败都正常', '为了修改测试期望'],
      0,
      '旧代码也通过的用例可能没有覆盖本次故障。',
    ],
    [
      '测试 8 人间通过后，还要测 4 人间，原因是？',
      ['增加构建产物', '改变测试框架', '防止把容量写成常量 8'],
      2,
      '替换输入可以验证规则是否真的依赖参数。',
    ],
  ],
} satisfies Lesson
