import { tasks, tables } from './src/data/tables.ts'
import { executeSqlOnDataset } from './src/services/sql.ts'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export const exercises = ['SQL', 'Pandas'].flatMap((domain) =>
  tasks.map(([title, task, sql, pandas, ordered = false], index) => {
    const isSql = domain === 'SQL'
    const sample =
      tasks[index < 4 ? (index === 0 ? 1 : 0) : index === 6 ? 8 : 6]
    return {
      id: domain.toLowerCase() + '-' + title.toLowerCase().replaceAll(' ', '-'),
      domain,
      topic: index < 4 ? 'Select rows' : index < 6 ? 'Ordering' : 'Grouping',
      title,
      task,
      ordered,
      example: sample[1] + '\n' + (isSql ? sample[2] : 'result = ' + sample[3]),
      hint: isSql ? sql : 'return ' + pandas,
      starter: isSql ? 'SELECT ' : 'def solve(df):\n    ',
      cases: tables.map((rows) => {
        const r = executeSqlOnDataset(sql, rows)
        assert.ok(r.success && r.rowCount, title + ' ' + r.error)
        const expected = r.data.map((row) => Object.values(row))
        if (!ordered)
          expected.sort(
            (a, b) =>
              String(a[0]).localeCompare(String(b[0])) ||
              Number(a[1]) - Number(b[1]),
          )
        return [JSON.stringify(rows), JSON.stringify(expected)]
      }),
    }
  }),
)
if (process.argv.includes('--write'))
  writeFileSync(
    'src/data/tabular.json',
    JSON.stringify(exercises, null, 2) + '\n',
  )
