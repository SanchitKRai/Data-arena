import { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Database,
  Table2,
  ChevronLeft,
} from 'lucide-react'
import {
  bank,
  readHistory,
  practiceKey,
  grade,
  type Exercise,
  type History,
  type Outcome,
} from '../services/practice'
import { addXpAndRecordAttempt } from '../services/storage'
import type { UserProfile } from '../types'
import './library.css'

export default function Library({
  update,
}: {
  update: (p: UserProfile) => void
}) {
  const [history, setHistory] = useState(readHistory)
  const [domain, setDomain] = useState('Python')
  const [topic, setTopic] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [id, setId] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Outcome>()
  const [warning, setWarning] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const track = bank.filter((q) => q.domain === domain)
  const list = track.filter(
    (q) =>
      (!topic || q.topic === topic) &&
      (!status ||
        (status === 'done' ? history[q.id]?.solved : !history[q.id]?.solved)) &&
      (q.title + ' ' + q.task + ' ' + q.topic)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const q = bank.find((item) => item.id === id)
  function open(key: string) {
    setId(key)
    setResult(undefined)
    window.scrollTo(0, 0)
  }
  function save(value: History) {
    setHistory(value)
    try {
      localStorage.setItem(practiceKey, JSON.stringify(value))
      setWarning(false)
    } catch {
      setWarning(true)
    }
  }
  async function submit(item: Exercise, code: string) {
    setBusy(true)
    setResult(undefined)
    let outcome: Outcome
    try {
      outcome = await grade(item, code)
    } catch {
      outcome = {
        error: 'Could not load the checker. Please retry.',
        unavailable: true,
        checks: [],
      }
    }
    if (!mounted.current) return
    setBusy(false)
    setResult(outcome)
    if (outcome.unavailable) return
    const passed =
      outcome.checks.length === item.cases.length &&
      outcome.checks.every((t) => t.passed)
    const old = history[item.id] || {}
    save({
      ...history,
      [item.id]: {
        ...old,
        draft: code,
        attempts: (old.attempts || 0) + 1,
        solved: old.solved || passed,
      },
    })
    if (!old.solved && passed)
      update(addXpAndRecordAttempt(20, true, false, item.domain, 100).profile)
  }
  if (!q)
    return (
      <section className="v2 library">
        <div className="spread">
          <h1>Exercise library</h1>
          <span>
            {bank.filter((q) => history[q.id]?.solved).length} / {bank.length}{' '}
            solved
          </span>
        </div>
        <p>
          Pick a skill. Study the example, then solve a new problem for 20 XP on
          your first pass.
        </p>
        <div className="tracks">
          {(['Python', 'SQL', 'Pandas'] as const).map((name, i) => {
            const Icon = [Code2, Database, Table2][i]
            const pool = bank.filter((q) => q.domain === name)
            return (
              <button
                key={name}
                aria-pressed={domain === name}
                onClick={() => {
                  setDomain(name)
                  setTopic('')
                  setSearch('')
                  setStatus('')
                }}
              >
                <Icon size={19} />
                {name}
                <span>
                  {pool.filter((q) => history[q.id]?.solved).length}/
                  {pool.length}
                </span>
              </button>
            )
          })}
        </div>
        <div className="filters">
          <input
            type="search"
            aria-label="Search exercises"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises"
          />
          <select
            aria-label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">All topics</option>
            {[...new Set(track.map((q) => q.topic))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            aria-label="Completion"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All exercises</option>
            <option value="todo">Unsolved</option>
            <option value="done">Solved</option>
          </select>
        </div>
        {!list.length && (
          <button
            className="subtle"
            onClick={() => {
              setSearch('')
              setTopic('')
              setStatus('')
            }}
          >
            No results · Clear filters
          </button>
        )}
        <div className="catalog">
          {list.map((item) => (
            <button key={item.id} onClick={() => open(item.id)}>
              <small>{item.topic}</small>
              <span>{item.title}</span>
              {history[item.id]?.solved ? (
                <span className="solved">
                  <CheckCircle2 size={16} /> Solved
                </span>
              ) : history[item.id]?.draft ? (
                'Resume'
              ) : (
                'Start'
              )}
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
      </section>
    )
  const code = history[id]?.draft ?? q.starter
  const next = list.find((item) => item.id !== id && !history[item.id]?.solved)
  const passed =
    result?.checks.length === q.cases.length &&
    result.checks.every((t) => t.passed)
  return (
    <section className="v2 library" key={id}>
      <div className="spread">
        <button className="subtle" disabled={busy} onClick={() => open('')}>
          <ChevronLeft size={16} />
          All exercises
        </button>
        <span>
          {q.domain} / {q.topic}
        </span>
      </div>
      {warning && (
        <p role="alert">Browser storage unavailable. Progress may be lost.</p>
      )}
      <div className="lesson">
        <article>
          <small>Worked example</small>
          <pre>{q.example}</pre>
          {q.domain === 'Python' ? (
            <p>{q.hint}</p>
          ) : (
            q.cases.map(([raw], i) => {
              const rows = JSON.parse(raw) as Record<string, string | number>[]
              return (
                <details open={i === 0} key={raw}>
                  <summary>Dataset {i + 1}</summary>
                  <table>
                    <thead>
                      <tr>
                        {Object.keys(rows[0]).map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, j) => (
                        <tr key={j}>
                          {Object.values(row).map((v, k) => (
                            <td key={k}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )
            })
          )}
        </article>
        <article>
          <small>Your turn</small>
          <h2>{q.title}</h2>
          <p>{q.task}</p>
          <p>
            {q.domain === 'SQL'
              ? 'Query dataset with one SELECT. Use the requested column order.'
              : q.domain === 'Pandas'
                ? 'Return a DataFrame in the requested column order. pandas is imported as pd.'
                : 'Return the answer from solve(x).'}
          </p>
          <pre className="light">
            {q.domain === 'Python'
              ? 'solve(' + q.cases[0][0] + ')'
              : 'Dataset 1'}{' '}
            → {q.cases[0][1]}
          </pre>
          <textarea
            aria-label="Solution"
            spellCheck={false}
            autoCapitalize="none"
            disabled={busy}
            value={code}
            onChange={(e) => {
              setResult(undefined)
              save({
                ...history,
                [id]: { ...history[id], draft: e.target.value },
              })
            }}
          />
          <div className="spread">
            <button
              className="subtle"
              disabled={busy}
              onClick={() => {
                if (confirm('Replace your draft with the starter?')) {
                  save({
                    ...history,
                    [id]: { ...history[id], draft: q.starter },
                  })
                  setResult(undefined)
                }
              }}
            >
              Reset
            </button>
            <button
              className="primary"
              disabled={
                busy || !code.trim() || code.trim() === q.starter.trim()
              }
              onClick={() => submit(q, code)}
            >
              {busy ? 'Checking…' : 'Check answer'}
            </button>
          </div>
          <div role="status">
            {result?.error && <pre className="error">{result.error}</pre>}
            {result?.checks.map((t) => (
              <pre key={t.label} className={t.passed ? 'pass' : 'error'}>
                {t.passed ? '✓ ' : '× '}
                {t.label}
                {'\nExpected ' + t.expected + ' · Got ' + t.actual}
              </pre>
            ))}
            {passed && (
              <button className="primary" onClick={() => open(next?.id || '')}>
                {next ? 'Next exercise' : 'Back to library'}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </article>
      </div>
    </section>
  )
}
