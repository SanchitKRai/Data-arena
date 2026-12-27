import { ArrowRight, CalendarCheck, RotateCcw, Target } from 'lucide-react'
import { bank, type History, type Exercise } from '../services/practice'
import { dayLabel, plan } from '../services/schedule'

export function Today({
  history,
  day,
  open,
}: {
  history: History
  day: number
  open: (id: string) => void
}) {
  const { daily, complete, due, upcoming, focus, personalized } = plan(
    bank,
    history,
    day,
  )
  const reviews = due.filter((q) => q !== daily)
  function row(q: Exercise, reason: string) {
    return (
      <button className="planRow" key={q.id} onClick={() => open(q.id)}>
        <span>
          <strong>{q.title}</strong>
          <span>
            {q.domain} · {q.topic}
          </span>
        </span>
        <span>{reason}</span>
        <ArrowRight size={16} />
      </button>
    )
  }
  return (
    <section className="v2 today">
      <div className="spread">
        <h1>Today’s practice</h1>
        <span>{dayLabel(day)} · Local time</span>
      </div>
      <p>
        Start with one daily problem, then revisit earlier work. Each first
        solution earns 20 XP. Reviews are for recall.
      </p>
      <div className="daily">
        <small>
          <CalendarCheck size={18} /> Daily challenge{' '}
          {complete ? ' · Complete' : ''}
        </small>
        <h2>{daily.title}</h2>
        <p>
          {daily.domain} · {daily.task}
        </p>
        <button className="primary" onClick={() => open(daily.id)}>
          {complete
            ? 'Practice again'
            : history[daily.id]?.lastTry === day
              ? 'Resume challenge'
              : 'Start challenge'}
          <ArrowRight size={16} />
        </button>
      </div>
      <div className="planGrid">
        <article>
          <h3>
            <RotateCcw size={18} />
            Review queue · {reviews.length}
          </h3>
          <p>
            Successful recalls come back after 1, 3, 7, 14 and then 30 days.
            Misses return immediately.
          </p>
          {reviews.map((q) =>
            row(
              q,
              history[q.id]?.stage === -1
                ? 'Retry'
                : history[q.id].due != null && history[q.id].due! < day
                  ? 'Overdue'
                  : 'Due today',
            ),
          )}
          {!reviews.length && (
            <p className="solved">No other reviews due today.</p>
          )}
          {upcoming.length > 0 && (
            <details>
              <summary>Upcoming reviews · {upcoming.length}</summary>
              {upcoming.map((q) => (
                <p key={q.id}>
                  {dayLabel(history[q.id].due!)} · {q.domain} · {q.title}
                </p>
              ))}
            </details>
          )}
        </article>
        <article>
          <h3>
            <Target size={18} />
            Recommended for you
          </h3>
          {focus ? (
            <>
              <p>
                {personalized
                  ? 'You missed problems in ' +
                    focus.topic +
                    '. Try a different one to check your understanding.'
                  : 'Try a new exercise. Missed topics will guide your next recommendation.'}
              </p>
              {row(focus, 'New')}
            </>
          ) : (
            <p>
              You’ve tried the whole library. Check upcoming reviews to keep
              practicing.
            </p>
          )}
          <p>
            Recommendations use your exercise library attempts in this browser.
          </p>
        </article>
      </div>
    </section>
  )
}
