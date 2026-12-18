import { expect, it } from 'vitest'
import { javaLessons, lessons, sqlLessons } from '../../src/course/catalog'
import { restore, complete, current, fresh } from '../../src/storage/progress'
it('乱序证据去重，错误存档不污染其他章', () => {
  const s = restore(lessons, {
    active: 'booking',
    chapters: { booking: { evidence: { root: [3, 2, 3, -1, 20, 0] } }, types: 7 },
  })
  expect(s.chapters.booking.evidence.root).toEqual([3, 2, 0])
  expect(s.chapters.types).toEqual(fresh())
  expect(s.active).toBe('booking')
})
it('旧的 Java 存档扩充课程后保留进度，长 SQL 仍能恢复', () => {
  const previous = restore(javaLessons, null)
  previous.active = 'booking'
  previous.chapters.types.answers.parse = 'Integer.parseInt(guests)'
  const upgraded = restore(lessons, previous)
  expect(upgraded.active).toBe('booking')
  expect(upgraded.chapters.types.answers).toEqual(previous.chapters.types.answers)
  const lesson = sqlLessons[0]
  const step = lesson.tasks[0]
  expect(upgraded.chapters[lesson.id]).toEqual(fresh())
  const answer = '-- ' + '字段说明'.repeat(180) + '\n' + step.example
  upgraded.chapters[lesson.id].answers[step.id] = answer
  expect(restore(lessons, upgraded).chapters[lesson.id].answers[step.id]).toBe(answer)
})
it('切章、调序、草稿和小测独立恢复', () => {
  const s = restore(lessons, null)
  const l = lessons[0],
    p = s.chapters.types
  for (const t of l.tasks) {
    p.answers[t.id] = t.kind === 'case' ? t.question[1][t.question[2]] : t.example
    if (t.kind === 'case') p.evidence[t.id] = [0, 1]
  }
  p.drafts.parse = 'unsubmitted'
  expect(current(l, p)).toBe(3)
  expect(complete(l, p)).toBe(false)
  p.quiz = l.quiz.map((q) => q[2])
  const next = restore([...lessons].reverse(), s)
  expect(next.chapters.types).toEqual(p)
  expect(complete(l, next.chapters.types)).toBe(true)
})
