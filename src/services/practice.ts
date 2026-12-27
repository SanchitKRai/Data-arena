import python from '../data/python.json'
import tabular from '../data/tabular.json'
import { executePythonCode } from './codeRunner'
export type Exercise = {
  id: string
  domain: 'Python' | 'SQL' | 'Pandas'
  topic: string
  title: string
  task: string
  starter: string
  example: string
  hint: string
  ordered?: boolean
  cases: string[][]
}
export const bank = [...python, ...tabular] as Exercise[]
export type Check = {
  passed: boolean
  label: string
  expected: string
  actual: string
}
export type Outcome = { error?: string; unavailable?: boolean; checks: Check[] }
export async function grade(q: Exercise, code: string): Promise<Outcome> {
  if (q.domain === 'SQL') {
    const query = code.trim().replace(/;$/, '')
    if (!/^select\s/i.test(query) || query.includes(';'))
      return { error: 'Enter one SELECT query on dataset.', checks: [] }
    const { executeSqlOnDataset } = await import('./sql')
    const checks: Check[] = []
    for (const [raw, expected] of q.cases) {
      const r = executeSqlOnDataset(query, JSON.parse(raw))
      if (!r.success) return { error: r.error || 'Query failed', checks: [] }
      const actual = r.data.map((row) => Object.values(row))
      const normalize = (rows: unknown[][]) =>
        JSON.stringify(
          q.ordered ? rows : rows.map((row) => JSON.stringify(row)).sort(),
        )
      checks.push({
        label: 'Dataset ' + (checks.length + 1),
        expected,
        actual: JSON.stringify(actual),
        passed: normalize(actual) === normalize(JSON.parse(expected)),
      })
    }
    return { checks }
  }
  const pandas = q.domain === 'Pandas'
  const tests = q.cases.map(([raw, expectedOutput], i) => {
    const frame = 'solve(pd.DataFrame(' + raw + ')).values.tolist()'
    const input = pandas
      ? q.ordered
        ? frame
        : 'sorted(' + frame + ')'
      : 'solve(' + raw + ')'
    return {
      input,
      expectedOutput,
      description: pandas ? 'Dataset ' + (i + 1) : input,
    }
  })
  const result = await executePythonCode(
    (pandas ? 'import pandas as pd\n' : '') + code,
    tests,
  )
  return {
    error: result.error,
    unavailable: result.unavailable,
    checks: (result.testCaseResults || []).map((t) => ({
      ...t,
      label: t.description,
    })),
  }
}
export const practiceKey = 'arena_practice_021'
export type History = Record<
  string,
  {
    draft?: string
    solved?: boolean
    attempts?: number
    due?: number
    stage?: number
    misses?: number
    lastTry?: number
    lastPass?: number
    reviewDraft?: string
    reviewDay?: number
  }
>
export function readHistory(): History {
  try {
    const data = JSON.parse(localStorage.getItem(practiceKey) || '{}')
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}
