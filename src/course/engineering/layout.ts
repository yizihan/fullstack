import type { Lesson } from '../../domain'
import { incident } from '../helpers'

const tree =
  'booking-core/\n├─ pom.xml\n├─ src/main/java/       生产源码根\n├─ src/test/java/       测试源码根\n└─ target/              构建后生成'
export default {
  id: 'maven-layout',
  name: 'Maven 工程',
  minutes: 24,
  file: 'booking-core',
  title: '把预约规则放进一个能交付的 Maven 工程',
  scene:
    '前两阶段写过的 BookingRules 和它的测试还散落在同一个目录。现在把它们整理为预约服务可依赖的 Java 模块。',
  theory:
    '把 package.json 和 npm scripts 作为起点理解 Maven。项目根目录的 pom.xml 描述构件和依赖，Maven 还约定了源码位置与构建阶段。本章采用默认目录和 JAR 打包。',
  js: 'src/booking/rules.js → dist/',
  java: 'src/main/java/ → target/classes/',
  reading: [
    '包名、目录和打包有什么关系？',
    'Java 包是类的命名空间。按约定，包名 lab.booking 在源码根下面对应 lab/booking。生产类和测试类可以声明同一个包，但分属两个源码根。src/main/resources 通常存放配置等资源。',
    'clean 属于单独的清理生命周期。默认生命周期从校验、编译、测试编译、单元测试到打包，再到验证、安装和部署。指定 package 会执行前面的阶段。这里假定标准插件绑定，mvn clean package 的产物是模块 JAR，不保证能直接 java -jar 启动。',
  ],
  terms: [
    ['Maven', 'Java 项目构建和依赖管理工具。mvn 是命令行入口。'],
    ['POM', 'Project Object Model，项目对象模型，常用 XML 文件 pom.xml 描述。'],
    ['package', 'Java 源码中的包声明，也指 Maven 生成分发产物的阶段，注意上下文。'],
    ['JAR', 'Java Archive，Java 归档。本章存放主代码的编译结果与资源。'],
    ['target', 'Maven 默认构建输出目录。classes 放生产类，test-classes 放测试类。'],
    ['test-compile', '编译测试源码的阶段，早于执行测试。'],
    ['-DskipTests', '设置插件属性以跳过测试运行。不能据此断言测试已经通过。'],
  ],
  summary:
    '从源码根和包名推导完整路径。生产类放 main，测试类放 test。读日志先找到最早失败的插件目标和文件行号。修复后执行 mvn clean package，在 target 下核对模块名与版本。',
  tasks: [
    {
      kind: 'engineering',
      id: 'sources',
      rule: 'paths',
      file: '工程目录',
      language: 'plaintext',
      title: '将两个类归入正确目录',
      goal: '两者都属于 lab.booking 包。填入 BookingRules.java 和 BookingRulesTest.java 相对工程根的完整路径，每行一条，顺序不限。',
      starter: 'src/BookingRules.java\nsrc/BookingRulesTest.java',
      example: 'src/main/java/lab/booking/BookingRules.java\nsrc/test/java/lab/booking/BookingRulesTest.java',
      hint: '先选 main 或 test，再把包名中的点换成路径分隔符。',
      note: '生产类参与主代码编译。测试类留在测试源码根，可以使用测试依赖，不应混进主 JAR。',
      material: ['默认目录', tree],
    },
    {
      kind: 'engineering',
      id: 'namespace',
      rule: 'declaration',
      file: 'BookingRules.java',
      language: 'java',
      title: '修复生产类的包声明',
      goal: '只填写文件开头的 package 语句。让类的全限定名为 lab.booking.BookingRules。',
      starter: 'package src.main.java.lab.booking;',
      example: 'package lab.booking;',
      hint: '包名不含源码根，也不含类名。以分号结束。',
      note: 'Java 包名由源码声明决定。目录按惯例跟随包名，移动文件后要核对声明与 import。',
      material: [
        '目标文件',
        'src/main/java/lab/booking/BookingRules.java\n\n// 在此声明包名\npublic class BookingRules { … }',
      ],
    },
    incident(
      'logs',
      '读懂测试编译失败',
      '检查构建摘要、首条错误和已有类。找出打包前首先需要修复的地方。',
      [
        ['构建记录', '[INFO] compiler:compile 完成\n[INFO] compiler:testCompile\n[ERROR] BUILD FAILURE'],
        [
          '首条错误',
          'BookingRulesTest.java:[3,19] package lab.rules does not exist\nimport lab.rules.BookingRules;',
        ],
        ['已有类', 'src/main/java/lab/booking/BookingRules.java\npackage lab.booking;'],
      ],
      [
        '目前能确定什么？',
        ['单元测试的断言不通过', '测试文件的 import 仍引用旧包', '已经生成了新的 JAR'],
        1,
        '测试源码还没编译成功，断言尚未执行。',
      ],
      '定位文件名与行号，再对照实际包名。',
      'import lab.booking.BookingRules;',
      '同包时也可以删除这个多余的导入。解决首个编译错误后再运行构建，才能判断断言是否通过。',
    ),
    {
      kind: 'engineering',
      id: 'artifact',
      rule: 'build',
      file: '构建命令',
      language: 'shell',
      title: '清理、测试并生成 JAR',
      goal: '假定导入已修复。用一条 Maven 命令先清理旧产物，再执行单元测试、打包，停在 package，不安装或发布。',
      starter: 'mvn clean compile',
      example: 'mvn clean package',
      hint: '在 mvn 后依次写 clean 与期望到达的最后一个阶段。不要跳过测试。',
      note: '按当前 POM，产物为 target/booking-core-1.0.0.jar。目标是可复用的 Java 类库。此处只推演阶段，不启动 Maven。',
      material: [
        '模块信息',
        'artifactId = booking-core\nversion = 1.0.0\npackaging = jar\n\n常用阶段\ncompile → test-compile → test → package → verify → install → deploy',
      ],
    },
  ],
  quiz: [
    [
      '测试依赖在主代码编译时报找不到，先核对什么？',
      ['测试类是否误放进 src/main/java', '是否把 target 加入仓库', '是否已经部署'],
      0,
      '主代码编译不会正常使用 test 作用域的依赖，先查源码归属。',
    ],
    [
      '标准工程执行 mvn clean test 后一定会有新 JAR 吗？',
      ['一定有', '只有失败时才有', '不会，test 在 package 之前'],
      2,
      '指定 test 只执行到测试阶段，打包在之后。',
    ],
  ],
} satisfies Lesson
