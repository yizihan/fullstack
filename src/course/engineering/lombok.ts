import type { Lesson } from '../../domain'
import { incident } from '../helpers'
import { bookingFields } from '../../engines/engineering/lombok'

export default {
  id: 'lombok',
  name: 'Lombok',
  minutes: 22,
  file: 'Booking.java',
  title: '预约状态为什么不能随便改？',
  scene: '预约编号和人数在创建时确定，备注可修改，审批状态只能通过业务方法改变。',
  theory:
    'Lombok 在编译时处理注解，生成构造器和访问方法。读类时要考虑调用方最终能使用哪些方法。练习假设已配置注解处理与所需 import。',
  js: 'const id = booking.id',
  java: 'String id = booking.getId();',
  reading: [
    '哪些样板代码值得生成？',
    '构造器负责初始化对象。这里 id 和 people 是没有初始值的 final 字段，必须在构造时确定。remark 可以稍后补，status 以 PENDING 开始。把所有字段都暴露给构造器会让调用方直接传入审批状态。',
    '类级 @Getter 为本例四个字段生成读取方法。类级 @Setter 会给可写字段生成写入方法。可以用字段级 @Setter(AccessLevel.NONE) 关闭某个 setter，也可以只给允许修改的字段加 @Setter。下方片段用模型展示常见生成结果，省略 import 和注解处理器细节。',
  ],
  terms: [
    ['annotation', '注解，以 @ 开头，为编译器、框架或处理工具提供附加信息。'],
    ['final', '这里的字段只能初始化一次。引用固定不代表它指向的对象完全不可变。'],
    ['@RequiredArgsConstructor', '为未初始化的 final 字段以及未初始化、标记 @NonNull 的字段生成构造参数。'],
    ['@AllArgsConstructor', '本例中生成接收四个实例字段的构造器，包括状态。'],
    ['@Getter / @Setter', '生成读取 / 写入方法。这里普通 String 与 int 字段使用 getXxx 和 setXxx 命名。'],
    ['AccessLevel.NONE', '用于指定字段时，关闭对应方法生成。'],
  ],
  summary:
    '对照生成前后的代码看调用者能做什么。构造器只接受创建必需的数据，按需开放访问方法。审批状态应交给检查权限和状态转换的业务方法维护。',
  tasks: [
    {
      kind: 'engineering',
      id: 'required',
      rule: 'constructor',
      file: 'Booking.java',
      language: 'java',
      title: '只接收两项必填数据',
      goal: '在类上只写一个 Lombok 构造器注解。构造参数必须恰好是 id 和 people，保留 status 的默认值。',
      starter: '@AllArgsConstructor',
      example: '@RequiredArgsConstructor',
      hint: '对比 Required、All 和 No 三种参数策略。点“预览推演”观察构造器。',
      note: '两个未初始化的 final 字段按声明顺序成为参数。可选的 remark 和已有初值的 status 无需调用方提供。',
      material: ['注解作用于整个类', bookingFields],
    },
    {
      kind: 'engineering',
      id: 'read',
      rule: 'getters',
      file: 'Booking.java',
      language: 'java',
      title: '开放读取，暂不允许写入',
      goal: '保留刚才的必需参数构造器，并添加类级注解，为四个字段生成公开读取方法。不能生成任何 setter。',
      starter: '@RequiredArgsConstructor\n@Setter',
      example: '@Getter\n@RequiredArgsConstructor',
      hint: 'Getter 用于读取。注解的先后顺序不影响本题结果。',
      note: '调用方可以读取 getId、getPeople、getRemark、getStatus。能读字段并不意味着能通过 setter 改动它。',
      material: ['类级注解位置', bookingFields],
    },
    {
      kind: 'engineering',
      id: 'restrict',
      rule: 'setters',
      file: 'Booking.java',
      language: 'java',
      title: '关闭审批状态的 setter',
      goal: '现在类上已有 @Setter。只在 status 字段前填写一个注解，完全取消 setStatus 的生成，同时保留公开的 setRemark。',
      starter: '@Setter(AccessLevel.PUBLIC)',
      example: '@Setter(AccessLevel.NONE)',
      hint: 'PRIVATE 仍会生成私有方法，本题要求完全不生成。',
      note: '字段级设置可覆盖类级设置。这里的 final 字段也没有 setter。生产代码还可以从类上移除 @Setter，只标记 remark。',
      material: [
        '只编辑 status 前的注解',
        '@Getter\n@Setter\n@RequiredArgsConstructor\n' +
          bookingFields.replace('  private String status', '  // 在这里添加注解\n  private String status'),
      ],
    },
    incident(
      'review',
      '评审一次审批状态变更',
      '结合对象接口与审批约定，决定谁负责状态变更。',
      [
        ['已开放的方法', 'Booking(String id, int people)\nString getStatus()\nvoid setRemark(String value)'],
        ['业务规则', '只有管理员可以批准 PENDING 预约。CANCELLED 不允许改为 APPROVED。'],
      ],
      [
        '接入审批接口时该怎么做？',
        [
          '恢复公开 setStatus 并直接拷贝请求值',
          '通过校验权限和当前状态的审批流程调用受控方法',
          '把 status 改成 public',
        ],
        1,
        '关闭 setter 只能减少误用，还要让实际审批流程执行权限和状态检查。',
      ],
      '区分任意写入状态与执行业务动作。',
      'booking.approve();  // 示意，需要自行实现',
      'approve 是业务方法，Lombok 不会自动生成这条审批规则。',
    ),
  ],
  quiz: [
    [
      '本例新增一个未初始化的 final String roomCode，会发生什么？',
      ['必需参数构造器多一个参数', '自动得到公开 setter', '不影响构造器'],
      0,
      '@RequiredArgsConstructor 会将它纳入构造参数。',
    ],
    [
      '哪个做法能让 status 保持可读但不生成 setter？',
      ['只生成 setter', '移除 getter', '保留 getter 并关闭 status 的 setter'],
      2,
      '读取和写入可以独立控制。',
    ],
  ],
} satisfies Lesson
