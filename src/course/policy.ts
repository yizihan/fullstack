import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '从策略回调过渡到接口',
    'ApprovalPolicy 定义审核决策需要哪些输入和输出。Regular 和 Training 都提供 public boolean required(...)。public 让调用方能通过该接口访问方法。',
    '调用方只拿到 ApprovalPolicy 时，也能调用 required。真正执行哪个实现由实例决定。此处模型只验证两个实现的返回条件，实例分派通过案例讲解。',
  ],
  id: 'policy',
  name: '接口与多态',
  file: 'ApprovalPolicy.java',
  minutes: 20,
  title: '换一种房间，就要改一次预约流程吗？',
  scene: '普通会议室直接通过。培训室有外部来宾或超过 10 人就需要审批。让同一调用点使用不同规则。',
  theory:
    '接口规定对象能做什么，实现类提供具体行为。像给 JS 函数传入不同回调，Java 可以把实现对象交给同一个接口变量，调用时选择对象自己的实现。',
  js: 'const submit = rule => rule(12, false)',
  java: 'interface ApprovalPolicy { boolean required(int n, boolean guest); }',
  terms: [
    ['interface', '接口，声明一组行为约定。'],
    ['implements', '实现接口。具体类需要提供接口要求的方法。'],
    ['@Override', '标记重写，让编译器检查方法签名是否匹配。'],
    ['required', '是否必须审批。true 表示转审批，不表示预约成功。'],
  ],
  summary:
    '调用方依赖 ApprovalPolicy，普通室和培训室各自实现 required。新增房型时先写策略与测试，再把正确的实例交给调用方。',
  tasks: [
    e(
      'regular',
      '普通室直接通过',
      '输入已经过合法性与容量校验。普通室永远不需要审批，返回布尔常量。',
      'class Regular implements ApprovalPolicy {\n    public boolean required(int n, boolean guest) {\n        return §;\n    }\n}',
      'true',
      'false',
      '看清 required 的语义。',
      'false 表示无需审批，后续仍需判断时段冲突。',
      [
        [{ n: 12, guest: true }, false],
        [{ n: 2, guest: false }, false],
      ],
    ),
    e(
      'training',
      '培训室按规则审批',
      '外宾 guest 为真或人数 n 超过 10 时返回真。',
      'class Training implements ApprovalPolicy {\n    public boolean required(int n, boolean guest) {\n        return §;\n    }\n}',
      'guest && n > 10',
      'guest || n > 10',
      '有一项成立就足够。',
      '人数等于 10 且没有外宾时直接通过。',
      [
        [{ n: 10, guest: false }, false],
        [{ n: 11, guest: false }, true],
        [{ n: 1, guest: true }, true],
        [{ n: 12, guest: true }, true],
      ],
    ),
    incident(
      'dispatch',
      '追踪实际调用',
      '检查变量声明与注入对象，判断走哪种实现。',
      [
        ['调用点', 'boolean review = policy.required(12, false);'],
        ['初始化', 'ApprovalPolicy policy = new Training();'],
      ],
      [
        '会发生什么？',
        ['接口没有方法体所以失败', '走 Regular，直接通过', '走 Training，转审批'],
        2,
        '实际对象是 Training，12 超过阈值。',
      ],
      '变量类型约束可以调用的方法，实际对象决定行为。',
      'ApprovalPolicy policy = new Training();',
      '这种调用方式称为多态。切换实现时调用点保持不变。',
    ),
  ],
  quiz: [
    [
      '新增一种审批策略最直接的做法？',
      ['复制预约流程', '新增实现类并接入选择逻辑', '删除接口'],
      1,
      '把变化留在策略实现与选择处。',
    ],
    [
      '@Override 能帮助发现什么？',
      ['方法名拼错导致没有重写', '接口延迟', '人数不合法'],
      0,
      '重写标记让编译器检查方法约定。',
    ],
  ],
} satisfies Lesson
