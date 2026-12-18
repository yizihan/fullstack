import { it, expect } from 'vitest'
import { engineeringLessons, javaLessons, sqlLessons, lessons } from '../../src/course/catalog'
import type { EngineeringTask } from '../../src/domain'
import { checkEngineering } from '../../src/grading/engineering'
import { restore } from '../../src/storage/progress'

function exercise(rule: EngineeringTask['rule']) {
  const task = engineeringLessons
    .flatMap((lesson) => lesson.tasks)
    .find((t) => t.kind === 'engineering' && t.rule === rule)
  if (!task || task.kind !== 'engineering') throw Error('缺少练习 ' + rule)
  return task
}
const check = (rule: EngineeringTask['rule'], source: string, answers: Record<string, string> = {}) =>
  checkEngineering(exercise(rule), source, answers)

it('路径按职责解析，接受 Windows 路径和反向排列', () => {
  const files = exercise('paths').example.split('\n')
  expect(check('paths', files.reverse().join('\n').replaceAll('/', '\\')).pass).toBe(true)
  expect(check('paths', files.join('\n').replace('/test/', '/main/')).pass).toBe(false)
  expect(check('declaration', 'package lab . booking ;').pass).toBe(true)
})
it('只推演所需阶段，不允许跳过测试或发布', () => {
  expect(check('build', './mvnw -q clean package').pass).toBe(true)
  for (const cmd of [
    'mvn clean package -DskipTests',
    'mvn clean package clean',
    'mvn package',
    'mvn clean install',
    'mvn clean test',
    'mvn clean deploy package',
    'mvn clean package && echo 1',
  ]) {
    expect(check('build', cmd).pass, cmd).toBe(false)
  }
})
it('XML 按元素和值检查，允许注释、空白和顺序变化', () => {
  const code = exercise('dependency').example
  expect(
    check(
      'dependency',
      code
        .replace('<scope>test</scope>', '')
        .replace('<dependency>', '<dependency><!-- 课程基线 --><scope> test </scope>'),
    ).pass,
  ).toBe(true)
  for (const wrong of [
    code.replace('</groupId>', '</name>'),
    code.replace('<scope>test</scope>', '<!-- <scope>test</scope> -->'),
    code.replace('</scope>', '</scope><scope>test</scope>'),
    code + code,
    '<!DOCTYPE dependency>' + code,
    code.replace('5.11.4', '5.11.5'),
  ]) {
    expect(check('dependency', wrong).pass).toBe(false)
  }
})
it('调整直接依赖前后展示两个不同的版本来源', () => {
  expect(check('tree', 'mvn -Dincludes=lab.booking:slot-api dependency:tree').lines.join(' ')).toMatch(
    /notifier → slot-api:1\.0 +\[选中\]/,
  )
  expect(
    check('pin', exercise('pin').example.replace('</dependency>', '<scope>compile</scope></dependency>'))
      .lines[2],
  ).toContain('2.0  [选中]')
  expect(
    check('pin', exercise('pin').example.replace('</dependency>', '<scope>test</scope></dependency>')).pass,
  ).toBe(false)
})
it('构造器参数与 setter 对照来自注解推演', () => {
  const view = check('getters', '@RequiredArgsConstructor @Getter')
  expect(view.pass).toBe(true)
  expect(view.lines[0]).toBe('public Booking(String id, int people) {')
  expect(view.lines).toHaveLength(8)
  expect(check('getters', '@RequiredArgsConstructor @Getter @Setter').pass).toBe(false)
  const limited = check('setters', '@Setter(value = AccessLevel.NONE)')
  expect(limited.pass).toBe(true)
  expect(limited.lines.join(' ')).toContain('setRemark')
  expect(limited.lines.join(' ')).not.toContain('setStatus')
  expect(check('setters', '@Setter(AccessLevel.PRIVATE)').pass).toBe(false)
})
const custom = '@CsvSource({ "0, 5, false", "3, 5, true", "5, 5, true", "7, 5, false" })'
it('真实期望必须在旧实现上暴露边界，拒绝伪失败或缺少参数', () => {
  expect(
    check('assertion', 'Assertions.assertEquals(expected, BookingRules.fits(people,capacity));').pass,
  ).toBe(true)
  expect(check('csv', custom).pass).toBe(true)
  expect(check('csv', custom).title).toContain('1 / 4')
  expect(check('csv', custom.replace('5, 5, true', '5, 5, false')).pass).toBe(false)
  expect(check('csv', custom.replace('3, 5, true', '3, 5, false')).pass).toBe(false)
  expect(check('csv', '@CsvSource({ "3, 5, true" })').pass).toBe(false)
  expect(check('csv', '@CsvSource({ "3, 5, true" "5, 5, true" })').pass).toBe(false)
})
it('修复使用用户原参数并追加不同容量，不接受固定阈值', () => {
  const report = check('repair', 'return capacity >= people && people > 0;', { csv: custom })
  expect(report.pass).toBe(true)
  expect(report.lines[2]).toContain('5 人 / 5 座   false → true')
  expect(check('repair', 'return people > 0 && people <= 5;', { csv: custom }).pass).toBe(false)
  expect(check('repair', 'return true;').pass).toBe(false)
})
it('19 章存档升级以及参数组恢复', () => {
  const old = restore([...javaLessons, ...sqlLessons], null)
  old.active = 'inflated'
  old.chapters.inflated.drafts.baseline = 'SELECT id FROM bookings'
  const next = restore(lessons, old)
  expect(next.active).toBe(old.active)
  expect(next.chapters.inflated).toEqual(old.chapters.inflated)
  expect(Object.keys(next.chapters)).toHaveLength(23)
  next.chapters.junit.answers = { assert: exercise('assertion').example, csv: custom }
  expect(restore(lessons, next).chapters.junit.answers.csv).toBe(custom)
})
