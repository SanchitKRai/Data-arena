import assert from 'node:assert/strict'
import { recordAttempt, plan, localDay } from './src/services/schedule.ts'
import python from './src/data/python.json' with { type: 'json' }
import tables from './src/data/tabular.json' with { type: 'json' }
const bank = [...python, ...tables]
assert.equal(
  new Set(Array.from({ length: 132 }, (_, i) => plan(bank, {}, i).daily.id))
    .size,
  132,
)
for (const size of [37, 74, 111]) {
  const pool = bank.slice(0, size)
  const rotation = pool.map((_, index) => plan(pool, {}, index).daily.id)
  assert.equal(new Set(rotation).size, size)
}
const legacy = { attempts: 4, solved: true }
assert.equal(recordAttempt(legacy, false, 100).misses, 4)
assert.equal(recordAttempt(legacy, true, 100).misses, 3)
let h = {}
let day = 100
for (const interval of [1, 3, 7, 14, 30, 30]) {
  h = recordAttempt(h, true, day)
  assert.equal(h.due, day + interval)
  assert.equal(recordAttempt(h, true, day).stage, h.stage)
  assert.equal(plan(bank, { [bank[1].id]: h }, day).upcoming.length, 1)
  day = h.due
  assert.equal(plan(bank, { [bank[1].id]: h }, day).due.length, 1)
}
h = recordAttempt(h, false, day)
assert.equal(h.stage, -1)
assert.equal(h.due, day)
assert.equal(recordAttempt(h, true, day).due, day + 1)
const missed = bank.find((q) => q.title === 'Pair sums')
const personalized = plan(bank, { [missed.id]: h }, day)
assert.equal(personalized.focus.topic, missed.topic)
assert.notEqual(personalized.focus.id, missed.id)
assert.ok(personalized.personalized)
assert.equal(
  plan(bank, { [missed.id]: { solved: true, attempts: 1 } }, day).due.length,
  1,
)
assert.equal(
  localDay(new Date(2028, 2, 1, 0, 0)) -
    localDay(new Date(2028, 1, 29, 23, 59)),
  1,
)
console.log(
  'Daily rotation, personal topic selection, v02.1 carryover, calendar boundaries, spacing and retry checks passed',
)
