import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Lightbulb, Play, RotateCcw } from 'lucide-react'
import { lessons, pathKey, readPath } from '../data/path'
import {
  executePythonCode,
  type CodeExecutionResult,
} from '../services/codeRunner'
import { addXpAndRecordAttempt } from '../services/storage'
import type { UserProfile } from '../types'

export function Path({
  update,
  home,
}: {
  update: (p: UserProfile) => void
  home: () => void
}) {
  const [state, setState] = useState(readPath)
  const [saved, setSaved] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<CodeExecutionResult>()
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const lesson =
    lessons.find((l) => l.name === state.current) ??
    lessons.find((l) => !state.done.includes(l.name)) ??
    lessons[0]
  const { name, arg, title, cases } = lesson
  const starter = 'def ' + name + '(' + arg + '):\n    '
  const code = state.drafts[name] ?? starter
  const done = state.done.includes(name)
  const next = lessons.find(
    (l) => l.name !== name && !state.done.includes(l.name),
  )
  function save(change: Partial<typeof state>) {
    const value = { ...state, current: name, ...change }
    setState(value)
    try {
      localStorage.setItem(pathKey, JSON.stringify(value))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }
  function edit(text: string) {
    setResult(undefined)
    save({ drafts: { ...state.drafts, [name]: text } })
  }
  async function check() {
    if (busy) return
    setBusy(true)
    setResult(undefined)
    const tests = cases.map(([input, expectedOutput]) => ({
      input: name + '(' + input + ')',
      expectedOutput,
      description: title,
    }))
    const outcome = await executePythonCode(code, tests)
    if (!mounted.current) return
    setResult(outcome)
    setBusy(false)
    if (
      !done &&
      outcome.success &&
      outcome.testCaseResults?.length === tests.length &&
      outcome.testCaseResults.every((t) => t.passed)
    ) {
      save({ done: [...state.done, name], current: next?.name })
      update(addXpAndRecordAttempt(40, true, false, 'Python', 100).profile)
      // Keep the completed lesson visible until the learner continues.
      setState((old) => ({ ...old, current: name }))
    }
  }
  function select(current: string) {
    setResult(undefined)
    save({ current })
  }
  const passed = result?.testCaseResults?.filter((t) => t.passed).length
  return (
    <section className="v2">
      <div className="spread">
        <h1>Python practice</h1>
        <span>
          {state.done.length} of {lessons.length} complete
        </span>
      </div>
      <div className="steps">
        {lessons.map((l, i) => (
          <button
            key={l.name}
            disabled={busy}
            aria-current={name === l.name ? 'step' : undefined}
            onClick={() => select(l.name)}
          >
            {state.done.includes(l.name) ? <Check size={16} /> : i + 1}{' '}
            {l.title}
          </button>
        ))}
      </div>
      {!saved && (
        <p role="alert">
          Storage unavailable. Drafts and progress may be lost when you leave.
        </p>
      )}
      <div className="lesson" key={name}>
        <article>
          <small>01 / Worked example</small>
          <h2>{title}</h2>
          <p>{lesson.example}</p>
          <pre>{lesson.code}</pre>
          <small>Output</small>
          <pre className="light">{lesson.output}</pre>
          <p>{lesson.why}</p>
        </article>
        <article>
          <small>02 / Your turn</small>
          <h2>
            Write <code>{name}()</code>
          </h2>
          <p>{lesson.task}</p>
          <pre className="light">
            {name}({cases[0][0]}) → {cases[0][1]}
          </pre>
          <textarea
            aria-label="Python solution"
            autoCapitalize="none"
            spellCheck={false}
            value={code}
            disabled={busy}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                (e.ctrlKey || e.metaKey) &&
                code.trim() !== starter.trim()
              ) {
                e.preventDefault()
                void check()
              }
            }}
          />
          <div className="spread">
            <button
              className="subtle"
              disabled={busy}
              onClick={() => {
                if (confirm('Replace your solution with the starter code?'))
                  edit(starter)
              }}
            >
              <RotateCcw size={15} />
              Reset
            </button>
            <button
              className="primary"
              disabled={busy || code.trim() === starter.trim() || !code.trim()}
              onClick={check}
            >
              <Play size={15} />
              {busy ? 'Running Python…' : 'Check solution'}
            </button>
          </div>
          <details>
            <summary>
              <Lightbulb size={16} />
              Need a hint?
            </summary>
            {lesson.hint}
          </details>
          <div role="status">
            {result?.error && <pre className="error">{result.error}</pre>}
            {result?.output && <pre className="light">{result.output}</pre>}
            {result?.testCaseResults && (
              <>
                <h3>
                  {passed} of {cases.length} checks passed
                </h3>
                {result.testCaseResults.map((t) => (
                  <pre className={t.passed ? 'pass' : 'error'} key={t.input}>
                    {t.passed ? '✓ ' : '× '}
                    {t.input}
                    {'\nExpected ' + t.expected + ' · Got ' + t.actual}
                  </pre>
                ))}
              </>
            )}
            {done && !busy && (!result || passed === cases.length) && (
              <button
                className="primary"
                onClick={() => (next ? select(next.name) : home())}
              >
                {next ? 'Next · ' + next.title : 'Path complete · Back home'}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </article>
      </div>
      <p>
        Each lesson earns 40 XP on first completion. Practice attempts are
        ungraded. Drafts stay in this browser.
      </p>
    </section>
  )
}
