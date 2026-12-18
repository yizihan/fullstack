import type { Lesson } from '../domain'
export default {
  reading: [
    '读懂第一段 Java 代码',
    'class SeatCounter 定义一个类。大括号里是方法，static 让我们可以直接通过类调用它。remaining 前面的 int 表示返回整数，圆括号内按“类型 变量名”声明两个参数。String guests 收到文本，int capacity 收到容量。',
    'int count = …; 先计算等号右侧，再把结果存进左侧变量。return 把结果交回调用方。试着把 "8" 和 8 分别代入，观察带引号的文本与整数在结果表里的区别。',
  ],
  id: 'types',
  name: '类型与转换',
  minutes: 15,
  file: 'SeatCounter.java',
  title: '表单里的人数，为什么不能直接计算？',
  scene: 'A101 会议室能坐 10 人。Vue 表单传来字符串 "8"，后端要算出还剩几个座位。',
  theory:
    'JavaScript 做减法时会尝试把文本转成数字。Java 会先检查类型，String 不能直接参与减法。先把表单值解析为 int，再计算余量。',
  js: 'const remaining = 10 - "8"  // 2',
  java: 'int remaining = 10 - "8";  // 类型错误',
  terms: [
    ['String', '字符串类型。双引号里的 "8" 是文本，不能直接用作整数。'],
    ['int', 'integer，32 位有符号整数。声明 int count 就要求 count 保存整数。'],
    ['Integer.parseInt', 'parse 是解析。Integer 是整数包装类，parseInt 将合法的十进制文本转为 int。'],
    ['main', '程序入口方法。String[] args 是启动时传入的字符串数组。练习中只展示需要处理的业务方法。'],
    ['class', '类，组织字段和方法的定义。语句以分号结束，花括号标记代码块。'],
  ],
  summary:
    '记住表单跨过接口时的类型。String 保存原始文本，Integer.parseInt 负责转换，int 参与计算。用 "08" 和 "八" 分别验证格式与失败路径。转换成功后仍要判断人数是否合理。',
  tasks: [
    {
      kind: 'expr',
      id: 'parse',
      title: '把人数转换为整数',
      goal: '将表单字段 guests 转成 int，赋给 count。只修改编辑器中高亮的表达式。',
      context:
        'class SeatCounter {\n    static int remaining(String guests, int capacity) {\n        int count = §;\n        return capacity - count;\n    }\n}',
      starter: 'guests',
      example: 'Integer.parseInt(guests)',
      hint: '用 Integer 类的静态方法 parseInt，括号里传入原始字符串。不要给变量名加引号。',
      note: 'parseInt 接收 String，返回 int。即使 "08" 含前导零，按十进制解析后仍是 8。这里先单独检查 count 的值。',
      cases: [
        [{ guests: '8' }, 8],
        [{ guests: '12' }, 12],
        [{ guests: '08' }, 8],
      ],
    },
    {
      kind: 'expr',
      id: 'remaining',
      title: '计算剩余座位',
      goal: '用容量 capacity 减去转换后的人数 count。保留负数，让调用方知道差几个座位。',
      context: 'static int remaining(int capacity, int count) {\n    return §;\n}',
      starter: 'capacity',
      example: 'capacity - count',
      hint: '两个变量都是 int，直接做减法。恰好满员时结果是 0。',
      note: '计算与是否允许预约是两个问题。负数可以说明超额人数，是否拒绝交给业务规则决定。',
      cases: [
        [{ capacity: 10, count: 8 }, 2],
        [{ capacity: 4, count: 4 }, 0],
        [{ capacity: 6, count: 9 }, -3],
      ],
    },
    {
      kind: 'case',
      id: 'bad-input',
      title: '排查无法转换的输入',
      goal: '查看请求与错误记录，判断同一份代码为什么在另一笔预约中失败。',
      records: [
        ['请求样本', 'POST /bookings\n{ "guests": "八" }'],
        [
          '异常记录',
          'NumberFormatException: For input string: "八"\n  at Integer.parseInt(…)\n  at SeatCounter.remaining(SeatCounter.java:3)',
        ],
      ],
      question: [
        '哪一步最先失败？',
        ['读取会议室容量', '将 "八" 解析为整数', '执行整数减法'],
        1,
        '解析失败发生在赋值完成之前，后面的减法不会执行。',
      ],
      hint: '找出调用栈里第一个和输入转换有关的方法。',
      example: 'Integer.parseInt("八")',
      note: '该调用能通过类型检查，但文本格式不合法，运行时会抛出 NumberFormatException。第 09 章会处理这类错误。',
    },
  ],
  quiz: [
    [
      'int free = 10 - "3"; 会发生什么？',
      ['得到 7', '类型检查不通过', '得到字符串 "103"'],
      1,
      '减号不能直接连接 int 和 String，Java 不会像 JS 一样自动进行此转换。',
    ],
    [
      'parseInt("-2") 得到 -2 后，下一步该做什么？',
      ['校验人数必须为正', '直接通过预约', '改成字符串再相减'],
      0,
      '能够解析只说明格式可读，业务仍要拒绝非正人数。',
    ],
  ],
} satisfies Lesson
