export const lessons = [
  {
    title: 'Filter a list',
    name: 'passing',
    arg: 'scores',
    example: 'Keep only the temperatures above 20°C.',
    code: 'def warm(temps):\n    return [t for t in temps if t > 20]\n\nprint(warm([18, 25, 20, 31]))',
    output: '[25, 31]',
    why: 'The loop visits each temperature in order. The condition drops 18 and 20, so only 25 and 31 reach the new list.',
    task: 'Return a new list of scores at least 60. Keep the original order and any duplicates.',
    hint: 'Use >= to include the passing mark itself.',
    cases: [
      ['[40, 75, 60, 52]', '[75, 60]'],
      ['[90, 60, 90, 59]', '[90, 60, 90]'],
      ['[]', '[]'],
    ],
  },
  {
    title: 'Transform values',
    name: 'minutes',
    arg: 'hours',
    example: 'Convert distances from kilometres to metres.',
    code: 'def metres(km):\n    return [d * 1000 for d in km]\n\nprint(metres([2, 5]))',
    output: '[2000, 5000]',
    why: 'The expression before for changes every value. The number of items stays the same.',
    task: 'Return a list of durations in minutes given a list of hours. Hours may be fractional.',
    hint: 'Multiply each duration by 60.',
    cases: [
      ['[1, 2, 3]', '[60, 120, 180]'],
      ['[0, 0.5]', '[0, 30]'],
      ['[]', '[]'],
    ],
  },
  {
    title: 'Sum matching rows',
    name: 'revenue',
    arg: 'orders',
    example: 'Add only the expenses below zero.',
    code: 'def costs(amounts):\n    return sum(x for x in amounts if x < 0)\n\nprint(costs([-8, 3, -2]))',
    output: '-10',
    why: 'The filter selects two negative amounts. sum adds them without building a list.',
    task: 'Return the sum of positive order amounts. Ignore zero and refunds (negative amounts).',
    hint: 'Change the comparison in the generator. An empty sum is zero.',
    cases: [
      ['[12, -3, 0, 4]', '16'],
      ['[-10, -2]', '0'],
      ['[1.5, 2]', '3.5'],
    ],
  },
  {
    title: 'Clean text',
    name: 'emails',
    arg: 'addresses',
    example: 'Trim city names and put them in uppercase.',
    code: 'def cities(names):\n    return [n.strip().upper() for n in names]\n\nprint(cities([" Pune ", "Goa"]))',
    output: "['PUNE', 'GOA']",
    why: 'strip removes whitespace from both ends. The next method changes the case of the trimmed string.',
    task: 'Return the email addresses in lowercase with surrounding whitespace removed. Preserve order.',
    hint: 'Chain strip() and lower() on each address.',
    cases: [
      ['[" A@B.COM ", "c@d.in"]', "['a@b.com', 'c@d.in']"],
      ['["  ", "X@y.Z "]', "['', 'x@y.z']"],
      ['[]', '[]'],
    ],
  },
  {
    title: 'Count categories',
    name: 'votes',
    arg: 'choices',
    example: 'Count the number of orders from each city.',
    code: 'def orders(cities):\n    counts = {}\n    for city in cities:\n        counts[city] = counts.get(city, 0) + 1\n    return counts\n\nprint(orders(["Goa", "Goa", "Pune"]))',
    output: "{'Goa': 2, 'Pune': 1}",
    why: 'get starts a new city at zero. Each visit adds one to the previous count.',
    task: 'Return a dictionary mapping each poll choice to its vote count. Treat upper and lower case as distinct.',
    hint: 'Use the choice as both the key you read and the key you update.',
    cases: [
      ['["A","B","A"]', "{'A': 2, 'B': 1}"],
      ['["x","X"]', "{'x': 1, 'X': 1}"],
      ['[]', '{}'],
    ],
  },
  {
    title: 'Rank records',
    name: 'leaders',
    arg: 'rows',
    example: 'Sort product and price pairs from cheapest to most expensive.',
    code: 'def cheapest(items):\n    return sorted(items, key=lambda p: p[1])\n\nprint(cheapest([("tea", 8), ("ice", 2)]))',
    output: "[('ice', 2), ('tea', 8)]",
    why: 'The key function reads the second field of each pair. sorted returns a new list and keeps ties in their input order.',
    task: 'Return (player, score) pairs sorted by score, highest first. Keep ties in their original order.',
    hint: 'Pass reverse=True alongside the key function.',
    cases: [
      ['[("A",2),("B",5)]', "[('B', 5), ('A', 2)]"],
      ['[("Z",1),("A",1),("M",3)]', "[('M', 3), ('Z', 1), ('A', 1)]"],
      ['[]', '[]'],
    ],
  },
]
export const pathKey = 'arena_path_v2'
export function readPath(): {
  done: string[]
  drafts: Record<string, string>
  current?: string
} {
  try {
    const state = JSON.parse(localStorage.getItem(pathKey) || 'null')
    if (Array.isArray(state?.done) && state.drafts) return state
  } catch {
    /* session only */
  }
  return { done: [], drafts: {} }
}
