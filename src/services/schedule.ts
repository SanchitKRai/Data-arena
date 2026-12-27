import type { Exercise, History } from './practice'

export const intervals = [1, 3, 7, 14, 30]
export function localDay(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  )
}
export function dayLabel(day: number) {
  return new Date(day * 86400000).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  })
}
function previousMisses(entry: History[string]) {
  return entry.misses ?? Math.max(0, (entry.attempts ?? 0) - (entry.solved ? 1 : 0))
}

export function recordAttempt(
  old: History[string],
  passed: boolean,
  day: number,
) {
  const state = {
    ...old,
    misses: previousMisses(old),
    attempts: (old.attempts ?? 0) + 1,
    lastTry: day,
    solved: old.solved || passed,
  }
  if (!passed)
    return { ...state, stage: -1, due: day, misses: state.misses + 1 }
  // Repeating an early success never accelerates the next review.
  if (old.due != null && old.due > day) return { ...state, lastPass: day }
  const stage = Math.min((old.stage ?? -1) + 1, intervals.length - 1)
  return { ...state, stage, lastPass: day, due: day + intervals[stage] }
}

export function plan(bank: Exercise[], history: History, day: number) {
  // Keep the current cadence unless a future bank size shares a factor with 37.
  const step = bank.length % 37 === 0 ? 1 : 37
  const daily = bank[(day * step) % bank.length]
  const due: Exercise[] = [],
    upcoming: Exercise[] = []
  const difficulty = new Map<string, number>()
  const group = (q: Exercise) => q.domain + ' / ' + q.topic
  for (const q of bank) {
    const h = history[q.id]
    if (!h) continue
    if (h.due != null && h.due > day) upcoming.push(q)
    else if (h.attempts) due.push(q)
    const misses = previousMisses(h)
    if (misses > 0) {
      const weight =
        Math.min(4, misses) / (1 + Math.max(0, (h.stage ?? -1) + 1))
      difficulty.set(group(q), (difficulty.get(group(q)) ?? 0) + weight)
    }
  }
  const when = (q: Exercise) => history[q.id].due ?? day
  due.sort(
    (a, b) =>
      when(a) - when(b) ||
      (history[b.id].misses ?? 0) - (history[a.id].misses ?? 0),
  )
  upcoming.sort((a, b) => when(a) - when(b))
  const fresh = bank.filter((q) => q !== daily && !history[q.id]?.attempts)
  fresh.sort(
    (a, b) => (difficulty.get(group(b)) ?? 0) - (difficulty.get(group(a)) ?? 0),
  )
  const focus = fresh[0]
  return {
    daily,
    complete: history[daily.id]?.lastPass === day,
    due,
    upcoming,
    focus,
    personalized: focus && difficulty.has(group(focus)),
  }
}
