import { SaxesParser } from 'saxes'
import { observe } from './report'

const modulePath = 'lab/booking'
const phases = ['validate', 'compile', 'test-compile', 'test', 'package', 'verify', 'install', 'deploy']
export function paths(source: string) {
  const files = source
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/\\/g, '/').replace(/^\.\//, ''))
    .filter(Boolean)
  const main = 'src/main/java/' + modulePath + '/BookingRules.java'
  const test = 'src/test/java/' + modulePath + '/BookingRulesTest.java'
  return observe(
    '源文件归属',
    files.map(
      (f) =>
        f +
        ' → ' +
        (f.startsWith('src/main/java/')
          ? '生产源码'
          : f.startsWith('src/test/java/')
            ? '测试源码'
            : '未纳入默认源码目录'),
    ),
    ['只列出两个源文件', files.length === 2],
    ['生产类在 main 源码根下，包路径与类名一致', files.includes(main)],
    ['测试类在 test 源码根下，包路径与类名一致', files.includes(test)],
  )
}
export function declaration(source: string) {
  const match = /^package\s+([A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*)\s*;$/.exec(source)
  if (!match) throw Error('只填写 package 声明。包的各段用点连接，末尾保留分号。')
  const name = match[1].replace(/\s/g, '')
  return observe(
    '类名与约定路径',
    [name + '.BookingRules', 'src/main/java/' + name.replaceAll('.', '/') + '/BookingRules.java'],
    ['生产类声明与 lab.booking 包一致', name === 'lab.booking'],
    ['包名不包含源码根和类名', !name.startsWith('src.') && !name.endsWith('.BookingRules')],
  )
}
function mavenArgs(source: string) {
  const [tool, ...args] = source.split(/\s+/)
  if (!['mvn', 'mvnw', './mvnw', '.\\mvnw.cmd', 'mvn.cmd'].includes(tool))
    throw Error('请从 mvn 或 Maven Wrapper 开始。这里只解析命令，不调用终端。')
  return args
}
export function build(source: string) {
  const args = mavenArgs(source)
  const skip = args.some((a) => ['-DskipTests', '-DskipTests=true', '-Dmaven.test.skip=true'].includes(a))
  const goals = args.filter(
    (a) => !['-DskipTests', '-DskipTests=true', '-Dmaven.test.skip=true', '-q', '--quiet', '-B'].includes(a),
  )
  if (goals.some((a) => a !== 'clean' && !phases.includes(a)))
    throw Error('该命令超出练习范围。请只使用 clean 和默认生命周期中的常用阶段。')
  const log: string[] = []
  let cleaned = false,
    tested = false,
    artifact = false,
    extended = false
  for (const goal of goals) {
    if (goal === 'clean') {
      cleaned = true
      tested = false
      artifact = false
      log.push('clean → 清除旧 target/')
      continue
    }
    const index = phases.indexOf(goal)
    if (index > phases.indexOf('package')) extended = true
    log.push(phases.slice(0, index + 1).join(' → '))
    if (index >= 3) {
      tested = !skip
      log.push(skip ? '跳过测试' : '单元测试 · 假定已修复上一题的导入错误')
    }
    if (index >= 4) artifact = true
  }
  log.push(artifact ? 'target/booking-core-1.0.0.jar' : '没有可交付的新 JAR')
  return observe(
    '生命周期推演 · 仅列关键阶段',
    log,
    ['先清理构建目录', cleaned && goals[0] === 'clean'],
    ['实际安排单元测试，未跳过', tested],
    ['打包生成 JAR 并停在 package', artifact && !extended && goals.at(-1) === 'package'],
  )
}

// 本题只接收单个扁平 dependency 元素，交给 XML 解析器处理空白、注释、实体与标签配对。
function dependencyFields(source: string) {
  const fields = new Map<string, string>()
  const parser = new SaxesParser()
  const stack: string[] = []
  let value = ''
  const allowed = ['groupId', 'artifactId', 'version', 'scope']
  parser.on('doctype', () => {
    throw Error('本练习不使用 DTD。')
  })
  parser.on('opentag', (tag) => {
    if (Object.keys(tag.attributes).length) throw Error('依赖片段不需要属性。')
    if (!stack.length && tag.name !== 'dependency')
      throw Error('只提交一段 <dependency>，外层 dependencies 已提供。')
    if (stack.length > 1 || (stack.length === 1 && !allowed.includes(tag.name)))
      throw Error('本题不支持字段 ' + tag.name)
    if (fields.has(tag.name)) throw Error('字段重复：' + tag.name)
    stack.push(tag.name)
    value = ''
  })
  const append = (text: string) => {
    if (stack.length === 2) value += text
    else if (text.trim()) throw Error('请把依赖信息写在相应子元素内。')
  }
  parser.on('text', append)
  parser.on('cdata', append)
  parser.on('closetag', () => {
    const name = stack.pop()!
    if (stack.length === 1) fields.set(name, value.trim())
  })
  try {
    parser.write(source).close()
  } catch (e) {
    throw Error('XML 结构错误，请核对字段和结束标签。' + (e instanceof Error ? e.message : ''))
  }
  return fields
}

const group = 'lab.booking'
const artifact = 'slot-api'
export const dependencyTree =
  'booking-core:1.0.0\n├─ calendar:1.0 → util:1.0 → lab.booking:slot-api:2.0\n└─ notifier:1.0 → lab.booking:slot-api:1.0'
const routes = [
  { via: ['calendar', 'util'], version: '2.0' },
  { via: ['notifier'], version: '1.0' },
]
function resolve(direct?: string) {
  const candidates = direct ? [{ via: [], version: direct }, ...routes] : routes
  const nearest = candidates.reduce((a, b) => (b.via.length < a.via.length ? b : a))
  return candidates.map(
    (r) =>
      'booking-core → ' +
      [...r.via, 'slot-api:' + r.version].join(' → ') +
      (r === nearest ? '  [选中]' : '  [未选]'),
  )
}
export function tree(source: string) {
  const args = mavenArgs(source)
  const props = args.filter((a) => a.startsWith('-Dincludes='))
  if (args.some((a) => a !== 'dependency:tree' && !a.startsWith('-Dincludes=')))
    throw Error('本题支持 dependency:tree 和 -Dincludes=组名:构件名。')
  const goal = args.filter((a) => a === 'dependency:tree').length === 1
  const selected = props.length === 1 && props[0].slice(11) === group + ':' + artifact
  return observe(
    '依赖路径 · 教学样本',
    goal && (!props.length || selected) ? resolve() : ['未找到目标路径，请检查插件目标和筛选坐标。'],
    ['调用依赖树目标', goal],
    ['只筛选 lab.booking 下的 slot-api', selected],
  )
}
export function dependency(source: string, pin: boolean) {
  const fields = dependencyFields(source)
  const g = fields.get('groupId'),
    a = fields.get('artifactId'),
    v = fields.get('version')
  const scope = fields.get('scope') ?? 'compile'
  const [expectedGroup, expectedArtifact, version] = pin
    ? [group, artifact, '2.0']
    : ['org.junit.jupiter', 'junit-jupiter', '5.11.4']
  const target = g === expectedGroup && a === expectedArtifact
  const lines = ['坐标  ' + [g, a, v].map((x) => x || '缺失').join(':'), '作用域  ' + scope]
  if (pin) lines.push(...resolve(target && scope === 'compile' ? v : undefined))
  else
    lines.push(
      scope === 'test'
        ? '仅用于测试编译与测试运行'
        : scope === 'compile'
          ? '进入主代码编译和运行类路径，也能用于测试'
          : '本题只比较 test 和 compile',
    )
  return observe(
    pin ? '版本选择推演' : '依赖声明解析',
    lines,
    ['组名和构件名正确', target],
    ['版本符合题目指定的工程基线', v === version],
    [pin ? '生产代码需要 compile（可省略）' : '测试库应限制为 test', scope === (pin ? 'compile' : 'test')],
  )
}
