import { show, type Input, type Value } from '../domain'

type Type = 'int' | 'String' | 'boolean' | 'null'
interface Node {
  type: Type
  read: () => Value
}
const precedence: Record<string, number> = {
  '||': 1,
  '&&': 2,
  '==': 3,
  '!=': 3,
  '<': 4,
  '>': 4,
  '<=': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  '%': 6,
}
const fail = (msg: string): never => {
  throw new Error(msg)
}
const int = (v: number) => {
  if (!Number.isInteger(v) || v > 2147483647 || v < -2147483648) fail('超出本练习的 int 范围，不模拟溢出。')
  return v === 0 ? 0 : v
}
const required = (node: Node, type: Type, op: string) => {
  if (node.type !== type) fail('类型错误 · ' + op + ' 需要 ' + type + '，收到 ' + node.type + '。')
}
function binary(op: string, a: Node, b: Node, trace: string[]): Node {
  const logic = op === '&&' || op === '||'
  const equality = op === '==' || op === '!='
  const numeric = precedence[op] >= 5
  if (equality) {
    if (a.type === 'String' && b.type === 'String') fail('此练习不模拟字符串引用身份。比较内容请用 equals。')
    if (a.type !== b.type && ![a.type, b.type].every((t) => t === 'null' || t === 'String'))
      fail('类型错误 · 无法比较 ' + a.type + ' 和 ' + b.type)
  } else if (!(op === '+' && (a.type === 'String' || b.type === 'String'))) {
    required(a, logic ? 'boolean' : 'int', op)
    required(b, logic ? 'boolean' : 'int', op)
  }
  const type = !numeric ? 'boolean' : a.type === 'String' || b.type === 'String' ? 'String' : 'int'
  return {
    type,
    read() {
      const x = a.read()
      if ((op === '&&' && x === false) || (op === '||' && x === true)) {
        trace.push(show(x) + ' ' + op + ' … → 短路，跳过右侧')
        return x
      }
      const y = b.read()
      const l = Number(x),
        r = Number(y)
      if ((op === '/' || op === '%') && !r) fail('模拟运行异常 · 整数除数不能为 0。')
      const result = (() => {
        switch (op) {
          case '==':
            return x === y
          case '!=':
            return x !== y
          case '&&':
          case '||':
            return y
          case '<':
            return l < r
          case '>':
            return l > r
          case '<=':
            return l <= r
          case '>=':
            return l >= r
          case '+':
            return type === 'String' ? String(x) + String(y) : int(l + r)
          case '-':
            return int(l - r)
          case '*':
            return int(l * r)
          case '/':
            return int(Math.trunc(l / r))
          case '%':
            return int(l % r)
          default:
            return fail('不支持此操作')
        }
      })()
      trace.push(show(x) + ' ' + op + ' ' + show(y) + ' → ' + show(result))
      return result
    },
  }
}

// 先构建带类型的求值节点，再读值。短路分支仍须通过类型检查。
export function evaluate(source: string, input: Input, trace: string[] = []): Value {
  if (source.length > 600) fail('表达式请控制在 600 字符内。')
  const tokens = source.match(/"(?:[^"\\\n]|\\["\\nt])*"|[a-zA-Z_$][\w$]*|\d+|&&|\|\||[=!<>]=|\S/g) ?? []
  if (!tokens.length) fail('请先在高亮行写入表达式。')
  if (tokens.length > 160) fail('表达式过长，请拆分后再试。')
  let cursor = 0
  const peek = () => tokens[cursor]
  const take = () => tokens[cursor++]
  function expect(token: string) {
    if (take() !== token) fail('语法提示 · 第 ' + cursor + ' 个符号应为 ' + token)
  }
  function primary(depth: number): Node {
    const word = take()
    if (!word) return fail('语法提示 · 缺少操作数，请检查表达式末尾。')
    if (word === '(') {
      const inner = parse(1, depth + 1)
      expect(')')
      return inner
    }
    if (word === '!' || word === '-') {
      const inner = parse(7, depth + 1)
      required(inner, word === '!' ? 'boolean' : 'int', word)
      return { type: inner.type, read: () => (word === '!' ? !inner.read() : int(-Number(inner.read()))) }
    }
    if (word === 'Integer') {
      expect('.')
      expect('parseInt')
      expect('(')
      const arg = parse(1, depth + 1)
      expect(')')
      if (arg.type !== 'null') required(arg, 'String', 'parseInt')
      return {
        type: 'int',
        read() {
          const v = arg.read()
          if (typeof v !== 'string' || !/^[+-]?\d+$/.test(v))
            fail('模拟运行异常 · NumberFormatException，无法将 ' + show(v) + ' 解析为十进制整数。')
          const n = int(Number(v))
          trace.push('Integer.parseInt(' + show(v) + ') → ' + n)
          return n
        },
      }
    }
    if (/^\d+$/.test(word)) {
      if (/^0\d/.test(word)) fail('此处仅支持不带前导零的十进制字面量。')
      return { type: 'int', read: () => int(Number(word)) }
    }
    if (word.startsWith('"') && word.length > 1) return { type: 'String', read: () => JSON.parse(word) }
    if (word === 'null') return { type: 'null', read: () => null }
    if (word === 'true' || word === 'false') return { type: 'boolean', read: () => word === 'true' }
    if (!Object.hasOwn(input, word)) return fail('本题不支持「' + word + '」。请核对变量名与支持范围。')
    const value = input[word]
    return {
      type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'boolean' : 'String',
      read: () => value,
    }
  }
  function method(receiver: Node, depth: number): Node {
    expect('.')
    const name = take()
    required(receiver, 'String', name)
    if (!['equals', 'trim', 'isEmpty', 'length'].includes(name)) fail('此练习不支持该字符串方法。')
    expect('(')
    const arg = name === 'equals' ? parse(1, depth + 1) : undefined
    expect(')')
    return {
      type: name === 'trim' ? 'String' : name === 'length' ? 'int' : 'boolean',
      read() {
        const value = receiver.read()
        if (typeof value !== 'string')
          return fail('模拟运行异常 · NullPointerException，请在调用 ' + name + ' 前判断 null。')
        const result =
          name === 'trim'
            ? value.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, '')
            : name === 'length'
              ? value.length
              : name === 'isEmpty'
                ? !value.length
                : value === arg?.read()
        trace.push(show(value) + '.' + name + ' → ' + show(result))
        return result
      },
    }
  }
  function parse(min: number, depth: number): Node {
    if (depth > 32) fail('嵌套过深，请简化表达式。')
    let node = primary(depth)
    while (peek() === '.') node = method(node, depth)
    while (Object.hasOwn(precedence, peek()) && precedence[peek()] >= min) {
      const op = take()
      node = binary(op, node, parse(precedence[op] + 1, depth + 1), trace)
    }
    return node
  }
  const tree = parse(1, 0)
  if (peek()) fail('无法解析「' + peek() + '」。只写表达式，不需要 return 或分号。')
  return tree.read()
}
