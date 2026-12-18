import type { Lesson } from '../../domain'
import { incident } from '../helpers'
import { dependencyTree } from '../../engines/engineering/maven'
const junit = `<dependency>
  <groupId>org.junit.jupiter</groupId>
  <artifactId>junit-jupiter</artifactId>
  <version>5.11.4</version>
  <scope>test</scope>
</dependency>`
const pin = `<dependency>
  <groupId>lab.booking</groupId>
  <artifactId>slot-api</artifactId>
  <version>2.0</version>
</dependency>`
export default {
  id: 'maven-dependencies',
  name: '依赖管理',
  minutes: 26,
  file: 'pom.xml',
  title: '依赖树里有两个版本，工程到底用了哪个？',
  scene:
    '预约模块引入 JUnit 后，还发现新日历组件需要 slot-api 2.0，通知组件却间接带来 1.0。先确定来源，再调整版本。',
  theory:
    '依赖坐标像 npm 的包名与版本。Maven 还区分使用阶段。groupId 表示所属组织或项目组，artifactId 标识构件，version 指定版本。scope 决定在哪些类路径上可用。',
  js: 'npm ls <包名>',
  java: 'mvn dependency:tree',
  reading: [
    '依赖如何传进来，又如何选版本？',
    '直接写在当前 POM 里的叫直接依赖。经其他库引入的叫传递依赖。在这里的普通依赖图中，没有额外的 dependencyManagement、父级版本管理或排除项。比较从当前工程到目标构件的路径，较短者优先，深度相同则先声明者优先。',
    'compile 是默认作用域，生产编译和运行都可使用。test 仅用于测试编译与运行，JUnit 在这里选 test。指定版本后还要检查其他调用方的兼容性。slot-api 等 lab.booking 构件是课程样本，不会访问远程仓库。',
  ],
  terms: [
    ['GAV', 'groupId、artifactId、version 三个坐标字段的缩写。'],
    ['scope', '依赖作用域。本章比较默认 compile 和测试专用 test。'],
    ['dependency', '一项依赖声明，放在 dependencies 元素内部。'],
    ['dependency:tree', 'dependency 是插件前缀，tree 是打印依赖树的目标。'],
    ['-Dincludes', '-D 传递属性，这里的 includes 按组名和构件名过滤依赖路径。'],
    ['transitive dependency', '传递依赖。项目直接使用的 API 宜明确声明，避免只依赖其他组件顺便引入。'],
  ],
  summary:
    '按 GAV 找到构件，按作用域决定使用位置。版本冲突先查看依赖路径，再确定选中原因。必要时直接声明所需版本，随后复查依赖树并做兼容性回归。',
  tasks: [
    {
      kind: 'engineering',
      id: 'jupiter',
      rule: 'dependency',
      file: 'pom.xml',
      language: 'xml',
      title: '为预约测试添加 JUnit',
      goal: '在已提供的 dependencies 中填入一段 dependency。坐标为 org.junit.jupiter:junit-jupiter:5.11.4，仅在测试时使用。',
      starter: junit.replace('test', 'compile'),
      example: junit,
      hint: '将 scope 设为测试作用域。这里固定使用课程版本，省略 scope 意味着 compile。',
      note: 'junit-jupiter 是聚合依赖，供示例中的 Jupiter 测试使用。此题只检查给定 XML 片段，不安装包。',
      material: [
        '依赖要求',
        'pom.xml → project → dependencies\n\n组名       org.junit.jupiter\n构件       junit-jupiter\n课程版本   5.11.4\n主代码     不需要\n测试代码   需要',
      ],
    },
    {
      kind: 'engineering',
      id: 'filter',
      rule: 'tree',
      file: '依赖树命令',
      language: 'shell',
      title: '只追踪时间段接口的来源',
      goal: '写出查看依赖树的 Maven 命令，通过 -Dincludes 只筛选 lab.booking:slot-api。',
      starter: 'mvn dependency:tree',
      example: 'mvn dependency:tree -Dincludes=lab.booking:slot-api',
      hint: '在插件目标后传入 -Dincludes=组名:构件名。',
      note: '筛选只改变显示范围，不修改依赖。本章依赖图固定，可对照两条路径的深度。',
      material: ['依赖关系 · 教学样本', dependencyTree],
    },
    incident(
      'origin',
      '解释旧版本从哪里来',
      '对照两个引入路径和项目约束，找出当前生效的版本。',
      [
        ['日历路径', 'booking-core → calendar → util → slot-api:2.0'],
        ['通知路径', 'booking-core → notifier → slot-api:1.0'],
        ['项目约束', '项目尚未直接声明 slot-api，没有额外的版本管理、排除或作用域冲突。'],
      ],
      [
        '本例会选中哪个版本？',
        ['2.0，因为数字更大', '1.0，因为从 notifier 引入的路径更短', '两个版本都直接可用'],
        1,
        '通知路径只有两条边，日历路径有三条边。',
      ],
      '比较路径长度。版本数字不是此处决定胜负的依据。',
      'booking-core → notifier → slot-api:1.0',
      '直接声明版本会把这条路径缩短到一条边。',
    ),
    {
      kind: 'engineering',
      id: 'direct',
      rule: 'pin',
      file: 'pom.xml',
      language: 'xml',
      title: '为生产代码明确声明 2.0',
      goal: '添加单个 lab.booking:slot-api:2.0 直接依赖，生产编译和运行都可用。检查版本路径如何变化。',
      starter: pin.replace('2.0', '1.0'),
      example: pin,
      hint: '使用 compile，或省略这个默认作用域。不要把内部构件放到 test 下。',
      note: '直接路径现在最短。真实变更还要复测日历与通知两条业务链，版本选对并不保证二进制兼容。',
      material: ['调整前的版本路径', dependencyTree],
    },
  ],
  quiz: [
    [
      '只供 src/test/java 使用的 JUnit 应选哪个 scope？',
      ['runtime', 'test', 'compile'],
      1,
      '测试依赖应限于测试编译与执行。',
    ],
    [
      '本例调整后，为什么 slot-api 2.0 胜出？',
      ['直接依赖的路径最短', '它的版本号最高', '它声明在文件末尾'],
      0,
      '在给定依赖图中，直接声明让目标距离根项目只有一条边。',
    ],
  ],
} satisfies Lesson
