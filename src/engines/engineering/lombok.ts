import { observe } from './report'

export const bookingFields =
  'class Booking {\n  private final String id;\n  private final int people;\n  private String remark;\n  private String status = "PENDING";\n}'
const fields = [
  { name: 'id', type: 'String', required: true },
  { name: 'people', type: 'int', required: true },
  { name: 'remark', type: 'String', required: false },
  { name: 'status', type: 'String', required: false },
]
const ctorNames = ['RequiredArgsConstructor', 'AllArgsConstructor', 'NoArgsConstructor']
export function lombok(source: string, rule: 'constructor' | 'getters' | 'setters') {
  const fieldLevel = rule === 'setters'
  const annotations = new Map<string, string>()
  let rest = source
  while (rest) {
    const m =
      /^@(?:lombok\.)?([A-Za-z]+)(?:\s*\(\s*(?:(?:value\s*=\s*)?(?:lombok\.)?AccessLevel\.(NONE|PUBLIC|PRIVATE))?\s*\))?/.exec(
        rest,
      )
    if (!m) throw Error('只填写指定位置的 Lombok 注解。请检查 @、括号及访问级别。')
    const [, name, access] = m
    const allowed = fieldLevel ? ['Setter'] : [...ctorNames, 'Getter', 'Setter']
    if (!allowed.includes(name) || (ctorNames.includes(name) && access))
      throw Error('此处支持 ' + allowed.map((a) => '@' + a).join('、') + '。')
    if (annotations.has(name)) throw Error('注解重复：@' + name)
    annotations.set(name, access ?? 'PUBLIC')
    rest = rest.slice(m[0].length).trim()
  }
  if (fieldLevel) {
    annotations.set('RequiredArgsConstructor', 'PUBLIC')
    annotations.set('Getter', 'PUBLIC')
  }
  const constructors = ctorNames.filter((a) => annotations.has(a))
  const ctor = constructors[0]
  const args = fields.filter(
    (f) => ctor === 'AllArgsConstructor' || (ctor === 'RequiredArgsConstructor' && f.required),
  )
  const lines: string[] = []
  if (constructors.length === 1 && ctor !== 'NoArgsConstructor') {
    lines.push('public Booking(' + args.map((f) => f.type + ' ' + f.name).join(', ') + ') {')
    for (const f of args) lines.push('  this.' + f.name + ' = ' + f.name + ';')
    lines.push('}')
  } else
    lines.push(
      constructors.length > 1 ? '本题只演示一种构造器。' : 'id 和 people 两个 final 字段缺少初始化。',
    )
  const setters: string[] = []
  for (const field of fields) {
    const method = field.name[0].toUpperCase() + field.name.slice(1)
    const getter = annotations.get('Getter')
    if (getter && getter !== 'NONE')
      lines.push(
        getter.toLowerCase() + ' ' + field.type + ' get' + method + '() { return ' + field.name + '; }',
      )
    const setter = fieldLevel && field.name === 'remark' ? 'PUBLIC' : annotations.get('Setter')
    if (!field.required && setter && setter !== 'NONE') {
      setters.push(field.name)
      lines.push(
        setter.toLowerCase() +
          ' void set' +
          method +
          '(' +
          field.type +
          ' value) { this.' +
          field.name +
          ' = value; }',
      )
    }
  }
  return observe(
    '等价 Java 片段 · 教学推演',
    lines,
    ['构造器仅接收 id 和 people', constructors.length === 1 && ctor === 'RequiredArgsConstructor'],
    [
      rule === 'constructor' ? '本步仅生成构造器' : '四个字段都有公开读取方法',
      rule === 'constructor' ? !annotations.has('Getter') : annotations.get('Getter') === 'PUBLIC',
    ],
    [
      fieldLevel ? '只保留 setRemark，不生成 setStatus' : '不生成写入方法',
      fieldLevel ? setters.length === 1 && setters[0] === 'remark' : setters.length === 0,
    ],
  )
}
