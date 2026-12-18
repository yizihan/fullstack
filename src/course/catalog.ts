import type { Lesson } from '../domain'
import types from './types'
import strings from './strings'
import methods from './methods'
import overlap from './overlap'
import objects from './objects'
import policy from './policy'
import members from './members'
import maps from './maps'
import errors from './errors'
import lambda from './lambda'
import streams from './streams'
import booking from './booking'
import relations from './sql/relations'
import paging from './sql/paging'
import changes from './sql/changes'
import joins from './sql/joins'
import aggregate from './sql/aggregate'
import design from './sql/design'
import inflated from './sql/incident'
import layout from './engineering/layout'
import dependencies from './engineering/dependencies'
import lombok from './engineering/lombok'
import junit from './engineering/junit'

export const javaLessons: Lesson[] = [
  types,
  strings,
  methods,
  overlap,
  objects,
  policy,
  members,
  maps,
  errors,
  lambda,
  streams,
  booking,
]
export const sqlLessons: Lesson[] = [relations, paging, changes, joins, aggregate, design, inflated]
export const engineeringLessons: Lesson[] = [layout, dependencies, lombok, junit]
export const stages = [
  { name: 'Java 基础', lessons: javaLessons },
  { name: '数据库基础', lessons: sqlLessons },
  { name: 'Java 工程化', lessons: engineeringLessons },
]
export const lessons = stages.flatMap((stage) => stage.lessons)
export const planned = [
  'Spring Boot 与 HTTP 24–29',
  '数据持久化 30–35',
  '登录与权限 36–40',
  'Redis 与缓存 41–45',
  '数据库进阶 46–50',
  '后端进阶 51–55',
  '系统设计 56–60',
  '综合项目 61–70',
]
