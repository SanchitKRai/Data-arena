import assert from 'node:assert/strict'
import { REVISION_QUESTIONS as bank } from './src/data/questionsRevision.ts'
import { ANALYST_CHALLENGES as challenges } from './src/data/challengesAnalyst.ts'
import { BUILT_IN_DATASETS as datasets } from './src/data/sampleDatasets.ts'
import { matchesRows, executeSqlOnDataset as run } from './src/services/sql.ts'
import { lessons } from './src/data/path.ts'
import { loadPyodide } from 'pyodide'
assert.equal(new Set(bank.map((q) => q.id)).size, bank.length)
for (const q of bank) {
  assert.ok(q.prompt && q.feedback.explanation && q.hints.length === 3, q.id)
  if (q.options)
    assert.equal(q.options.filter((o) => o.id === q.correctAnswer).length, 1)
  if (q.format === 'write-code')
    assert.ok(q.testCases.length && q.feedback.correctedCode)
}
const py = await loadPyodide()
for (const l of lessons) {
  py.runPython(
    'import io, contextlib\nbuffer=io.StringIO()\nwith contextlib.redirect_stdout(buffer):\n    exec(' +
      JSON.stringify(l.code) +
      ')',
  )
  assert.equal(py.runPython('buffer.getvalue().strip()'), l.output)
}
for (const c of challenges) {
  const dataset = datasets.find((d) => d.id === c.datasetId)
  const task = c.tasks.find((t) => t.type === 'sql')
  const ref = run(task.starterCode, dataset.data)
  assert.equal(ref.rowCount, { 't-3': 7, 'e-1': 4, 's-1': 2 }[task.id])
  const reversed = { ...ref, data: [...ref.data].reverse() }
  assert.ok(matchesRows(ref, ref, true))
  assert.ok(!matchesRows(reversed, ref, true))
  assert.ok(matchesRows(reversed, ref, false))
  assert.ok(
    !matchesRows(run('SELECT * FROM dataset', dataset.data), ref, false),
  )
  assert.ok(
    !matchesRows(
      { ...ref, data: ref.data.map((r) => ({ ...r, extra: 0 })) },
      ref,
      false,
    ),
  )
}
console.log(
  'Passed',
  bank.length,
  'question structure checks,',
  lessons.length,
  'example outputs and',
  challenges.length,
  'SQL reference and mismatch checks.',
)
