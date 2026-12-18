import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '把类型参数读成查找关系',
    'Map<String, Room> 表示给一个字符串编号，可以取回一个 Room。尖括号约束的是键和值的类型。与 TS 不同，Java 的基本类型 int 不能直接用作泛型参数。',
    '按容量计数时，键 8 表示房间规格，值 3 表示这种房一共有三间。第一次没有旧值时用 0 起算。getOrDefault 只读取，需要 put 才能把计数写回。',
  ],
  id: 'maps',
  name: '映射与泛型',
  minutes: 22,
  file: 'RoomIndex.java',
  title: '怎样按编号快速找到会议室？',
  scene: '页面反复查找房间，还要统计每档容量有几间房。样本 A:4 表示编号 A 的 4 人间。',
  theory:
    'Map<K,V> 把键映射到值，K 是 Key，V 是 Value。泛型在编译时约束放入和取出的类型。用数字作类型参数要写包装类 Integer。',
  js: 'const byId = new Map(rooms.map(r => [r.id, r]))',
  java: 'byId.put(room.id(), room);',
  terms: [
    ['Map', '键值映射，同一个键最多关联一个值。HashMap 是实现之一。'],
    ['getOrDefault', '键不存在时返回指定的默认值，不会自动插入。'],
    ['Integer', 'int 的包装类。装箱将基本类型转换为对应对象。'],
    ['put', '添加或替换映射。重复键会覆盖原来的值。'],
  ],
  summary:
    '按编号查对象用 Map<String, Room>。统计容量用 Map<Integer, Integer>。查不到对象与数量为 0 含义不同。重复键要根据业务决定拒绝或覆盖。',
  tasks: [
    e(
      'index',
      '声明房间索引',
      '填入完整 Map 类型。键为编号，值为 Room。结果展示按 lookup 查到的容量，缺失返回 null。',
      '§ byId = new HashMap<>();\nfor (Room r : rooms) byId.put(r.id(), r);',
      'Map<Room, String>',
      'Map<String, Room>',
      '把查找条件写在前面，返回对象类型写在后面。',
      '样本中后写入的同编号房间替换先前记录。实际系统还要校验编号唯一性。',
      [
        [{ rooms: 'A:4,B:8', lookup: 'A' }, 4],
        [{ rooms: 'A:4,A:8', lookup: 'A' }, 8],
        [{ rooms: 'B:8', lookup: 'A' }, null],
      ],
      'index',
    ),
    e(
      'counts',
      '按容量分组计数',
      '填入计数器的 Map 类型，键和值都是整数。查询 lookup 容量的房间数。',
      '§ counts = new HashMap<>();\nfor (Room r : rooms) {\n    int n = r.capacity();\n    counts.put(n, counts.getOrDefault(n, 0) + 1);\n}',
      'Map<int, int>',
      'Map<Integer, Integer>',
      '泛型位置填写引用类型。',
      '首次遇到容量时从 0 加到 1。查找没出现的容量时也可以给出 0。',
      [
        [{ rooms: 'A:4,B:8,C:4', lookup: 4 }, 2],
        [{ rooms: 'A:4', lookup: 8 }, 0],
      ],
      'counts',
    ),
    incident(
      'missing',
      '查找缺失的房间',
      '检查查询链路，避免把不存在的房间当成零容量。',
      [
        ['已有键', 'A, B'],
        ['查询', 'Room room = byId.get("C");\nint seats = room.capacity();'],
      ],
      [
        '本例会发生什么？',
        ['容量为 0', '空指针异常', '自动创建房间'],
        1,
        '没有 C 对应的映射，get 返回 null。',
      ],
      '先看 get 的返回值。',
      'if (room == null) return;',
      '实际接口应明确反馈资源不存在，调用方法前先判断引用。',
    ),
  ],
  quiz: [
    [
      'Map<String, Room> 的 get 返回什么？',
      ['Room 或 null', '总是 int', '字符串数组'],
      0,
      '值类型是 Room，缺失时可返回 null。',
    ],
    ['同一键连续 put 两次，最终映射？', ['两个值', '第一个值', '最后写入的值'], 2, '普通 put 会替换旧映射。'],
  ],
} satisfies Lesson
