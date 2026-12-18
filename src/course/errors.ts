import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '怎样顺着调用栈找错误行？',
    '先读异常名字和出错的输入，再从上往下找离异常最近的业务代码行。库函数提示哪里失败，业务行告诉你是谁传入了这个值。核对样本后再决定改输入、改逻辑还是处理异常。',
    'catch 只处理类型匹配的异常。把 try 放到逐行调用的方法里，可以只标记坏行。返回 null 时必须先由调用方检查，再拆箱为 int，否则会引入新的空指针异常。',
  ],
  id: 'errors',
  name: '异常排查',
  file: 'GuestImport.java',
  minutes: 25,
  title: '名单导入到第三行就停了',
  scene: '批量导入会议人数时，某条记录中断了整个任务。保留错误行并继续处理其他记录。',
  theory:
    '编译期类型错误在执行前就会暴露。运行期异常要从调用栈找触发行。人数为负则属于业务错误，转换本身可能成功。先按错误类别确定处理位置。',
  js: 'Number("八")  // NaN',
  java: 'Integer.parseInt("八");  // NumberFormatException',
  terms: [
    ['try', '包住可能抛出异常的操作。'],
    ['catch', '捕获匹配的异常类型并处理，ex 是异常对象变量。'],
    ['stack trace', '调用栈，记录异常经过的方法和位置。先找最接近异常的业务代码行。'],
    ['NullPointerException', '对空引用调用实例方法时可能出现的异常。'],
  ],
  summary:
    '读异常类型和首个业务栈帧，再对照原始输入。逐行捕获 NumberFormatException，记录错误并继续。合法整数仍需业务校验，不要把错误统一改成 0。',
  tasks: [
    incident(
      'root',
      '收集故障证据',
      '从请求、调用栈和源码定位第一处失败。',
      [
        ['输入记录', '第 2 行 "3"\n第 3 行 "八"\n第 4 行 "12"'],
        [
          '调用栈',
          'NumberFormatException: For input string: "八"\n  at Integer.parseInt(…)\n  at GuestImport.read(GuestImport.java:17)',
        ],
        [
          '业务代码',
          '16  String raw = row.people();\n17  int count = Integer.parseInt(raw);\n18  save(count);',
        ],
      ],
      [
        '最先失败的是？',
        ['第 17 行数字格式异常', '第 18 行保存失败', '第 16 行空指针'],
        0,
        '异常类型、栈帧和行值一致。',
      ],
      '先对照行号，再读异常名。',
      'Integer.parseInt("八")',
      '解析失败时还未进入 save。应将处理边界缩到单行。',
    ),
    e(
      'recover',
      '缩小捕获范围',
      '在 catch 的括号中填写异常类型和变量名，只处理数字格式错误。此方法由外层循环逐行调用。',
      'Integer read(String raw) {\n    try { return Integer.parseInt(raw); }\n    catch (§) { return null; }\n}',
      'NullPointerException ex',
      'NumberFormatException ex',
      '找调用栈首行里的类名。',
      '用 Integer 返回可空结果。调用方应记录失败行，不能直接拆箱，也不应吞掉其他异常。',
      [
        [{ raw: '3' }, 3],
        [{ raw: '八' }, null],
        [{ raw: '12' }, 12],
        [{ raw: '-1' }, -1],
      ],
      'catch',
    ),
    e(
      'reject',
      '复测正常与错误数据',
      '调用方已分开记录 null。对成功解析的 count，只有 1 到 20 人可以入库。',
      'boolean accepted = §;',
      'count <= 20',
      'count > 0 && count <= 20',
      '检查上下边界。',
      '-1 可转换为整数，却应被业务规则拒绝。正常记录仍能写入。',
      [-1, 0, 1, 20, 21].map((count) => [{ count }, count > 0 && count <= 20]),
    ),
  ],
  quiz: [
    [
      'int count = "8"; 属于什么问题？',
      ['运行期异常', '编译期类型错误', '业务拒绝'],
      1,
      '类型不兼容，在真正执行前就会被发现。',
    ],
    [
      '只在整个循环外捕获并返回会怎样？',
      ['自动继续下一行', '失败行变成 0', '后面的记录可能不再执行'],
      2,
      '要继续处理下一条，应在单条记录的处理范围内恢复。',
    ],
  ],
} satisfies Lesson
