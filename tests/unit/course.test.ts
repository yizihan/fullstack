import { it, expect } from 'vitest'
import { lessons } from '../../src/course/catalog'
import { check } from '../../src/grading/check'
import { checkEngineering } from '../../src/grading/engineering'

it('目录标识唯一', () => {
  expect(new Set(lessons.map((l) => l.id)).size).toBe(23)
})
for (const lesson of lessons)
  it(lesson.name + ' 的完整通关与反例', () => {
    const answers: Record<string, string> = {}
    expect(lesson.quiz).toHaveLength(2)
    expect(lesson.tasks.length).toBeGreaterThanOrEqual(3)
    expect(new Set(lesson.tasks.map((t) => t.id)).size).toBe(lesson.tasks.length)
    for (const task of lesson.tasks) {
      expect(task.hint && task.note && task.example).toBeTruthy()
      if (task.kind === 'case') {
        expect(task.records.length).toBeGreaterThan(1)
        expect(task.question[1][task.question[2]]).toBeTruthy()
      } else if (task.kind === 'sql') {
        expect(lesson.sql && task.starter).toBeTruthy()
      } else if (task.kind === 'engineering') {
        const result = checkEngineering(task, task.example, answers)
        expect(result.pass, task.id + ' ' + result.lines.join(' ')).toBe(true)
        expect(checkEngineering(task, task.starter, answers).pass, task.id).toBe(false)
        expect(checkEngineering(task, '', answers).pass).toBe(false)
        answers[task.id] = task.example
      } else {
        expect(task.context.split('§')).toHaveLength(2)
        const rows = check(task, task.example, answers)
        expect(rows.length).toBeGreaterThanOrEqual(2)
        expect(
          rows.filter((r) => !r.pass),
          task.id,
        ).toEqual([])
        expect(
          check(task, task.starter, answers).some((r) => !r.pass),
          task.id,
        ).toBe(true)
        expect(check(task, '', answers).every((r) => !r.pass)).toBe(true)
        answers[task.id] = task.example
      }
    }
    for (const q of lesson.quiz) expect(q[1][q[2]] && q[3]).toBeTruthy()
  })
