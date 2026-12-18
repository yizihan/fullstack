import type { Lesson } from '../domain'
import { exercise as e } from './helpers'
export default {
  reading: [
    '值相同，引用也相同吗？',
    '你可以把引用想成访问对象的途径。两个对象都保存 A101，不代表它们就是同一个对象。Java 可能复用字符串常量，因而用 == 测试一对字面量时，错误写法有时也会得到真。',
    '从接口或数据库读回的文本不保证共享引用。先排除 null，再调用 trim 和 equals。像 JS 的可选链一样，你需要在访问之前想清楚“缺失”的分支应该返回什么。',
  ],
  id: 'strings',
  file: 'RoomCode.java',
  name: '字符串',
  minutes: 18,
  title: '编号明明相同，为什么查不到房间？',
  scene: '用户粘贴了带空格的会议室编号。部分旧预约还没有编号，列表页不能因此中断。',
  theory:
    'JS 的字符串原始值能用 === 比内容。Java 的 String 是对象，== 比较引用，equals 比较内容。对 null 调用方法会失败，检查顺序很重要。',
  js: 'const ok = code?.trim() === "A101"',
  java: 'boolean ok = code != null && code.trim().equals("A101");',
  terms: [
    ['null', '没有对象引用，与空字符串 "" 不同。'],
    ['trim', '返回去掉两端基础空白的字符串，不会改动原值。'],
    ['equals', '比较字符串内容，区分大小写。'],
    ['isEmpty', '长度为 0 时返回 true。'],
  ],
  summary:
    '先排除 null，再去掉两端空格，最后检查内容。不要用 == 比字符串内容，字符串常量复用可能让错误代码偶尔看起来正确。',
  tasks: [
    e(
      'trim',
      '去掉粘贴时的空格',
      '输入 raw 一定非空引用。保留编号内部的空格。',
      'String code = §;',
      'raw',
      'raw.trim()',
      '调用 trim()，注意方法的括号。',
      'String 不可变，trim 返回处理结果，需要接住这个返回值。',
      [
        [{ raw: ' A101 ' }, 'A101'],
        [{ raw: ' B 2' }, 'B 2'],
        [{ raw: '   ' }, ''],
      ],
    ),
    e(
      'present',
      '区分缺失与空白',
      '仅当 raw 存在且去空格后仍有内容才返回真。',
      'boolean present = §;',
      '!raw.isEmpty()',
      'raw != null && !raw.trim().isEmpty()',
      '先判断引用，利用 && 短路。! 表示取反。',
      '空串是对象，null 没有可调用的方法。全空格也要处理。',
      [
        [{ raw: null }, false],
        [{ raw: ' ' }, false],
        [{ raw: '' }, false],
        [{ raw: ' B202 ' }, true],
      ],
    ),
    e(
      'same',
      '按内容匹配房间',
      '用 expected 与清理后的 raw 比较内容。raw 可能缺失，expected 总是有效。',
      'boolean matches = §;',
      'raw == expected',
      'raw != null && expected.equals(raw.trim())',
      '比较两个字符串时用 equals，先保证 raw 能调用 trim。',
      '即使来源不同、引用不同，编号内容相同也能匹配。这里仅模拟内容比较。',
      [
        [{ raw: ' A101 ', expected: 'A101' }, true],
        [{ raw: 'a101', expected: 'A101' }, false],
        [{ raw: null, expected: 'A101' }, false],
        [{ raw: 'B202', expected: 'B202' }, true],
      ],
    ),
  ],
  quiz: [
    [
      'new String("A") 和另一份 new String("A") 应如何比较内容？',
      ['==', 'equals', '==='],
      1,
      '两个对象的地址可不同，equals 关心内容。',
    ],
    [
      'raw 为 null 时先算 raw.trim() 会怎样？',
      ['得到空串', '得到 null', '抛出空指针异常'],
      2,
      '短路保护必须放在方法调用之前。',
    ],
  ],
} satisfies Lesson
