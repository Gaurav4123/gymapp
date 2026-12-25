import { useState } from 'react'
import { SetLog } from '../components/SetLog'
import { Stage, type Shown } from '../components/Stage'
import { exercise } from '../data'
import { restText, type Workout } from '../plan/plan'
import { useAwake } from '../useAwake'

const units: Record<string, string> = { reps: 'Reps', sec: 'Seconds', min: 'Minutes' }

export function ExerciseScreen({ plan, at }: { plan: Workout; at: number }) {
  const target = plan.exercises[at]
  const e = exercise(target.id)!
  const [shown, setShown] = useState<Shown>({ mistake: null, wrong: false })
  const [muscle, setMuscle] = useState(0)
  useAwake()
  const link = (i: number) => `#/${plan.date}/${plan.exercises[i].id}`
  const following = plan.exercises[at + 1]

  return (
    <div className="exercise" data-plate={plan.plate}>
      <div className="pinned">
        <header className="bar">
          <a href={`#/${plan.date}`} aria-label={`Back to ${plan.title}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <h1>{e.name}</h1>
          <span aria-label={`Exercise ${at + 1} of ${plan.exercises.length}`}>{at + 1}/{plan.exercises.length}</span>
        </header>
        <Stage exercise={e} shown={shown} onShown={setShown} muscle={muscle} onMuscle={setMuscle} />
      </div>

      <main>
        <dl className="target">
          {target.unit !== 'min' && <div><dt>Sets</dt><dd>{target.sets}</dd></div>}
          <div><dt>{units[target.unit]}</dt><dd>{target.min === target.max ? target.min : `${target.min}–${target.max}`}</dd></div>
          {target.rest > 0 && <div><dt>Rest</dt><dd>{restText(target.rest).replace(/ .*/, '')}<small>{target.rest < 60 ? ' sec' : ' min'}</small></dd></div>}
        </dl>

        <SetLog target={target} date={plan.date} />

        {e.setup.length > 0 ? (
          <>
            <section>
              <h2>Set up</h2>
              <ol className="steps">{e.setup.map((s) => <li key={s}>{s}</li>)}</ol>
            </section>
            <section>
              <h2>{target.unit === 'reps' ? 'Do each rep' : 'While you go'}</h2>
              <ul className="cues">{e.cues.map((s) => <li key={s}>{s}</li>)}</ul>
            </section>
          </>
        ) : (
          <section>
            <h2>How to do it</h2>
            <p>Watch the model at 0.5× from a few sides, then look at the mistakes below. Start with a light weight.</p>
          </section>
        )}
        <section>
          <h2>Common mistakes</h2>
          <p>Tap one to see it on the model.</p>
          <div className="mistakes">
            {e.mistakes.map((m) => {
              const on = shown.wrong && shown.mistake?.id === m.id
              return (
                <button key={m.id} aria-pressed={on} onClick={() => setShown(on ? { mistake: null, wrong: false } : { mistake: m, wrong: true })}>
                  {m.label}
                </button>
              )
            })}
          </div>
        </section>
        <section>
          <h2>Muscles worked</h2>
          <p>Tap one to show only that muscle.</p>
          <div className="muscles">
            {e.muscles.map((m, i) => (
              <button
                key={m.name}
                aria-pressed={muscle === i + 1}
                onClick={() => {
                  setShown({ mistake: null, wrong: false })
                  setMuscle(muscle === i + 1 ? 0 : i + 1)
                }}
              >
                <span>{m.name}</span>
                <i style={{ inlineSize: `${m.share * 100}%` }} />
              </button>
            ))}
          </div>
        </section>
        <a className="link" href={`#/${plan.date}/swap/${e.id}`}>Swap for another exercise</a>
        <p className="note">The 3D model is a guide to the movement. Stop if something hurts.</p>
      </main>

      <div className="dock">
        {at > 0 && (
          <a className="back" href={link(at - 1)} aria-label={`Previous: ${exercise(plan.exercises[at - 1].id)!.name}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
        )}
        {following ? (
          <a className="go" href={link(at + 1)}><small>Next</small>{exercise(following.id)!.name}</a>
        ) : (
          <a className="go" href={`#/${plan.date}`}>Back to {plan.title}</a>
        )}
      </div>
    </div>
  )
}
