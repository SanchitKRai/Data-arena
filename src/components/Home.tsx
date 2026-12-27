import './library.css'
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  FlaskConical,
  MessagesSquare,
  Zap,
  CodeXml,
} from 'lucide-react'
import { lessons, readPath } from '../data/path'
import type { ArenaType } from '../types'
const modes = [
  [
    'revision',
    'Quick revision',
    'Test your recall with a short set of questions and instant feedback.',
    Zap,
    '#995507',
    '#fff1d6',
  ],
  [
    'analyst',
    'Data analyst',
    'Explore a dataset, write SQL and explain what the numbers mean.',
    ChartNoAxesCombined,
    '#007661',
    '#daf6ea',
  ],
  [
    'datascience',
    'Data science',
    'Investigate model performance and reason through trade-offs.',
    FlaskConical,
    '#4855ba',
    '#e7eaff',
  ],
  [
    'interview',
    'Mock interview',
    'Practice technical answers, live coding and follow-up questions.',
    MessagesSquare,
    '#ae4165',
    '#fce5ef',
  ],
] as const
export function Home({ go }: { go: (arena: ArenaType) => void }) {
  const { done, current } = readPath()
  const lesson =
    lessons.find((l) => l.name === current) ??
    lessons.find((l) => !done.includes(l.name)) ??
    lessons[0]
  return (
    <section className="v2">
      <div className="feature">
        <div>
          <small>
            <CodeXml size={18} /> Guided Python path
          </small>
          <h1>Learn by writing Python.</h1>
          <p>
            See a worked example, solve a similar problem, then check your code
            against real inputs.
          </p>
          <div className="start">
            <button className="primary" onClick={() => go('path')}>
              {done.length === lessons.length
                ? 'Review path'
                : current
                  ? 'Continue learning'
                  : 'Start learning'}{' '}
              <ArrowRight size={17} />
            </button>
            <span>{lesson.title}</span>
          </div>
          <div className="meter">
            {lessons.map((l) => (
              <i
                key={l.name}
                className={done.includes(l.name) ? 'filled' : ''}
              />
            ))}{' '}
            {done.length}/{lessons.length} lessons
          </div>
        </div>
        <div className="demo" aria-hidden="true">
          <div>
            <i />
            <i />
            <i /> <span>practice.py</span>
          </div>
          <pre>
            <em>def</em> <b>warm</b>(temps):{'\n'} <em>return</em> [t{' '}
            <em>for</em> t <em>in</em> temps <em>if</em> t &gt;{' '}
            <strong>20</strong>]{'\n\n'}
            <b>print</b>(warm([<strong>18, 25, 20, 31</strong>]))
          </pre>
          <footer>
            ❯ &nbsp; [25, 31] <span>✓ Output</span>
          </footer>
        </div>
      </div>
      <button className="libraryBanner todayLink" onClick={() => go('today')}>
        <Zap size={19} />
        Today’s practice{' '}
        <span>
          Daily challenge · Personal recommendations · Scheduled reviews
        </span>
        <ArrowRight size={18} />
      </button>
      <button className="libraryBanner" onClick={() => go('library')}>
        <CodeXml size={20} />
        Exercise library <span>108 Python · 12 SQL · 12 Pandas</span>
        <ArrowRight size={18} />
      </button>
      <div className="spread">
        <h2>Practice arenas</h2>
        <button className="subtle" onClick={() => go('progress')}>
          View progress <ArrowRight size={15} />
        </button>
      </div>
      <div className="modes">
        {modes.map(([id, title, copy, Icon, color, background]) => (
          <button key={id} onClick={() => go(id)}>
            <div className="spread">
              <span style={{ color, background }}>
                <Icon size={23} />
              </span>
              <ArrowUpRight size={19} />
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
          </button>
        ))}
      </div>
    </section>
  )
}
