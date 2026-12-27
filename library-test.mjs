import assert from 'node:assert/strict'
import { exercises } from './table-bank.mjs'
import python from './src/data/python.json' with { type: 'json' }
import tables from './src/data/tabular.json' with { type: 'json' }
assert.deepEqual(tables, exercises)
assert.equal(python.length, 108)
const bank = [...python, ...tables]
assert.equal(new Set(bank.map((q) => q.id)).size, 132)
for (const q of bank) {
  assert.ok(q.example && q.task && q.cases.length >= 2)
  assert.ok(new Set(q.cases.map((c) => c[1])).size >= 2, q.title)
}
console.log('132 unique exercises, varied cases and SQL outputs verified')
