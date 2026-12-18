export interface Observation {
  checks: [string, boolean][]
  title: string
  lines: string[]
}
export function observe(title: string, lines: string[], ...checks: Observation['checks']): Observation {
  return { title, lines, checks }
}
