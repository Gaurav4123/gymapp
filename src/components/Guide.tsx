import type { Exercise } from '../data'
import { restText, type Target } from '../plan/plan'
import type { Shown } from './Stage'

const units: Record<string, string> = { reps: 'Reps', sec: 'Seconds', min: 'Minutes' }

/** Sets, reps and rest. */
export function Amounts({ target }: { target: Target }) {
  return (
    <dl className="target">
      {target.unit !== 'min' && <div><dt>Sets</dt><dd>{target.sets}</dd></div>}
      <div><dt>{units[target.unit]}</dt><dd>{target.min === target.max ? target.min : `${target.min}–${target.max}`}</dd></div>
      {target.rest > 0 && <div><dt>Rest</dt><dd>{restText(target.rest).replace(/ .*/, '')}<small>{target.rest < 60 ? ' sec' : ' min'}</small></dd></div>}
    </dl>
  )
}

interface Props {
  exercise: Exercise
  unit: string
  shown: Shown
  onShown: (shown: Shown) => void
  muscle: number
  onMuscle: (muscle: number) => void
}

/** How to do an exercise, its mistakes and its muscles. The last two change what the model shows. */
export function Guide({ exercise: e, unit, shown, onShown, muscle, onMuscle }: Props) {
  return (
    <>
      {e.setup.length > 0 ? (
        <>
          <section>
            <h2>Set up</h2>
            <ol className="steps">{e.setup.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
          <section>
            <h2>{unit === 'reps' ? 'Do each rep' : 'While you go'}</h2>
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
              <button key={m.id} aria-pressed={on} onClick={() => onShown(on ? { mistake: null, wrong: false } : { mistake: m, wrong: true })}>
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
                onShown({ mistake: null, wrong: false })
                onMuscle(muscle === i + 1 ? 0 : i + 1)
              }}
            >
              <span>{m.name}</span>
              <i style={{ inlineSize: `${m.share * 100}%` }} />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
