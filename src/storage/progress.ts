import type { Lesson } from '../domain'

export interface Progress {
  drafts: Record<string, string>
  answers: Record<string, string>
  evidence: Record<string, number[]>
  quiz: number[]
}
export interface Session {
  active: string
  chapters: Record<string, Progress>
}
export const key = 'fullstacklab.v1'
export function fresh(): Progress {
  return { drafts: {}, answers: {}, evidence: {}, quiz: [] }
}
export function current(lesson: Lesson, p: Progress) {
  const i = lesson.tasks.findIndex((t) => !p.answers[t.id])
  return i < 0 ? lesson.tasks.length : i
}
export function complete(lesson: Lesson, p: Progress) {
  return current(lesson, p) === lesson.tasks.length && lesson.quiz.every((q, i) => q[2] === p.quiz[i])
}
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
function chapter(lesson: Lesson, raw: unknown) {
  const state = fresh()
  if (!record(raw)) return state
  for (const task of lesson.tasks) {
    const draft = record(raw.drafts) && raw.drafts[task.id]
    if (typeof draft === 'string') state.drafts[task.id] = draft
    if (task.kind === 'case') {
      const ids = record(raw.evidence) && raw.evidence[task.id]
      state.evidence[task.id] = Array.isArray(ids)
        ? [...new Set<number>(ids.filter((i) => Number.isInteger(i) && i >= 0 && i < task.records.length))]
        : []
    }
    const answer = record(raw.answers) && raw.answers[task.id]
    const limit = task.kind === 'sql' || task.kind === 'engineering' ? 4000 : 600
    if (typeof answer !== 'string' || !answer.trim() || answer.length > limit) return state
    if (
      task.kind === 'case' &&
      (state.evidence[task.id].length !== task.records.length ||
        answer !== task.question[1][task.question[2]])
    )
      return state
    state.answers[task.id] = answer
  }
  if (Array.isArray(raw.quiz)) {
    for (const [i, q] of lesson.quiz.entries()) {
      if (q[2] !== raw.quiz[i]) break
      state.quiz.push(q[2])
    }
  }
  return state
}
export function restore(lessons: Lesson[], raw: unknown): Session {
  const saved = record(raw) ? raw : {}
  const chapters = record(saved.chapters) ? saved.chapters : {}
  return {
    active: lessons.find((l) => l.id === saved.active)?.id ?? lessons[0].id,
    chapters: Object.fromEntries(lessons.map((l) => [l.id, chapter(l, chapters[l.id])])),
  }
}
