import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '字段、形参与局部变量',
    '字段跟随对象存在。方法参数和方法里的局部变量只在调用期间存在。形参和字段重名时，未加限定的名称优先指向形参。this 指明正在初始化的那个对象。',
    '对比 new Room(4) 与 new Room(8)。两次构造产生不同对象。如果容量是 static，两个对象都会读到同一个共享位置，第二次赋值就会影响第一间房。',
  ],
  id: 'objects',
  file: 'Room.java',
  name: '类与对象',
  minutes: 22,
  title: '两间会议室，怎么共用了一个容量？',
  scene: '创建第二间房间后，第一间房的容量也变成了 8。让每间房各自保存容量，并提供可预约判断。',
  theory:
    'class 描述一类对象，new 调用构造器创建实例。用 private 保护字段，通过实例方法暴露业务能力。构造器和类同名，不写返回类型。',
  js: 'class Room { constructor(n) { this.capacity = n } }',
  java: 'class Room { private int capacity; Room(int n) { capacity = n; } }',
  terms: [
    ['this', '当前对象。字段与形参同名时，this.capacity 明确指向字段。'],
    ['private', '限制外部直接访问，在类内维护有效状态。'],
    ['new', '创建对象并调用构造器。'],
    ['static', '类共享的成员。不同房间的容量应放在实例上。'],
  ],
  summary:
    '实例字段随对象分开，static 字段由类共享。注意 capacity = capacity 只是在给形参自身赋值。创建两个不同容量的对象分别验证。',
  tasks: [
    e(
      'assign',
      '修复构造器赋值',
      '把同名形参保存到实例字段。仅填赋值语句，省略分号。检查构造后的字段值。',
      'class Room {\n    private int capacity;\n    Room(int capacity) {\n        §;\n    }\n}',
      'capacity = capacity',
      'this.capacity = capacity',
      '用 this. 指明左侧字段。',
      '左边是当前房间的状态，右边是传进来的值。',
      [
        [{ capacity: 4 }, 4],
        [{ capacity: 8 }, 8],
      ],
      'assignment',
    ),
    e(
      'fits',
      '封装判断方法',
      'capacity 取自当前实例。只允许正数且不超过该房间容量。',
      'boolean fits(int people) {\n    return §;\n}',
      'people > 0',
      'people > 0 && people <= capacity',
      '直接使用实例字段，方法调用者只需传人数。',
      '相同人数传给不同对象，结果可以不同。',
      [
        [{ people: 5, capacity: 4 }, false],
        [{ people: 5, capacity: 8 }, true],
        [{ people: 0, capacity: 8 }, false],
        [{ people: 4, capacity: 4 }, true],
      ],
    ),
    incident(
      'shared',
      '排查容量串改',
      '对比两次构造后的状态。',
      [
        ['字段定义', 'private static int capacity;'],
        ['构造顺序', 'Room a = new Room(4);\nRoom b = new Room(8);\na.fits(5) → true'],
      ],
      [
        '应如何处理？',
        ['删除 static', '改成 public static', '交换创建顺序'],
        0,
        '每个实例需要独立保存容量。',
      ],
      '找出把字段变成共享状态的修饰符。',
      'private int capacity;',
      '去掉 static 后两个对象各自保存 4 与 8。换顺序只会影响哪个值最后写入。',
    ),
  ],
  quiz: [
    [
      '哪项是 Room 类的构造器？',
      ['void Room(int n)', 'Room(int n)', 'int Room()'],
      1,
      '构造器不声明返回类型。',
    ],
    [
      '外部为什么更适合调用 fits？',
      ['避免创建对象', '绕过访问权限', '集中维护规则'],
      2,
      '封装后调用方无需重复实现容量规则。',
    ],
  ],
} satisfies Lesson
