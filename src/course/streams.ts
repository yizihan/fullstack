import type { Lesson } from '../domain'
import { exercise as e, incident } from './helpers'
export default {
  reading: [
    '为什么写了 filter 还没筛选？',
    'JS 数组 filter 通常立即产生新数组。Java Stream 的中间操作先描述处理方式，等到 toList 等终止操作才开始消费流。完成一次消费后，再做另一份统计要从数据源重新创建流。',
    '看每一步的元素类型。filter 后仍是 Room，map(toId) 后变为 String。此时原先读取房间容量的判断就不能继续使用。',
  ],
  id: 'streams',
  name: 'Stream',
  file: 'AvailableRooms.java',
  minutes: 24,
  title: '可用列表为什么少了一间房？',
  scene: '用户需要 4 个座位，恰好 4 人的房间却消失了。追踪从原始数据到编号列表的每一步。',
  theory:
    'Stream 描述一条处理流水线。filter 保留符合条件的元素，map 改变元素类型，sorted 调整顺序。中间操作通常延迟到终止操作时才执行。样本 B:4:off 表示停用。',
  js: 'rooms.filter(available).sort(byId).map(toId)',
  java: 'rooms.stream().filter(available).map(toId).toList();',
  terms: [
    ['Stream', '流，描述对数据源的一系列操作，消费后不能直接重复使用。'],
    ['filter', '按谓词过滤元素，返回真才保留。'],
    ['map', '对每个元素做映射，例如从 Room 取出编号。'],
    ['sorted', '按给定比较器排序。'],
    ['toList', '终止操作，收集结果为不可修改列表。'],
  ],
  summary:
    '先把容量与状态条件验证好，再以 Room 排序，最后映射为编号列表。toList 触发求值。空列表也是有效结果。轨迹按逻辑步骤展示，不代表实际内部遍历次数。',
  tasks: [
    incident(
      'missing',
      '找出记录消失的位置',
      '查看输入和阶段快照。',
      [
        ['原始数据', 'A:4, B:4:off, C:6，需求 4 人'],
        ['过滤结果', 'available = r -> r.enabled() && r.capacity() > people\nfilter → [C]'],
        ['映射结果', 'map → ["C"]'],
      ],
      [
        '哪一项需要修正？',
        ['改编号排序', '改 map', '修正 filter 中的容量边界'],
        2,
        'A 在过滤阶段已消失，后续映射无法恢复。',
      ],
      '从最早不同的快照开始。',
      'capacity >= people',
      '恰好满员也应保留。',
    ),
    e(
      'available',
      '验证筛选条件',
      '对单个房间验证 available 的返回值。',
      'boolean available = §;',
      'enabled && capacity > people',
      'enabled && capacity >= people',
      '停用也要排除。',
      '筛选条件同时检查状态和容量。',
      [
        [{ capacity: 4, enabled: true, people: 4 }, true],
        [{ capacity: 4, enabled: false, people: 4 }, false],
        [{ capacity: 2, enabled: true, people: 4 }, false],
      ],
    ),
    e(
      'pipeline',
      '组合处理流水线',
      '已有 available、byId、toId 三个规则。用 filter、sorted、map、toList 得到按编号升序的可用房间编号，结果用逗号展示。',
      'List<String> ids = rooms.stream()\n    .§;',
      'map(toId).toList()',
      'filter(available).sorted(byId).map(toId).toList()',
      '在 map 改变类型前完成依赖 Room 的操作。',
      '教学模型按步骤展示数据。sorted 和 filter 在本例中可交换，但先筛选能减少排序的数据。',
      [
        [{ rooms: 'C:6,A:4,B:4:off', people: 4 }, 'A,C'],
        [{ rooms: 'D:2,E:8:off', people: 4 }, ''],
        [{ rooms: 'Z:4,A:6', people: 2 }, 'A,Z'],
      ],
      'pipeline',
    ),
  ],
  quiz: [
    ['以下哪个操作会触发流的消费？', ['filter', 'toList', 'map'], 1, 'toList 需要最终结果。'],
    [
      '映射成编号后为什么不能再用原 Room 比较器？',
      ['元素已变为 String', '没有数据', '排序会删除编号'],
      0,
      '操作要与当前元素类型一致。',
    ],
  ],
} satisfies Lesson
