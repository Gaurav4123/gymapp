import { Backup } from '../components/Backup'
import { Offline } from '../components/Offline'
import { TabBar } from '../components/TabBar'
import { amount, dayNames, exercise, type Day, nextWorkout, type Target, week } from '../data'
import { setsOn } from '../lifts/lifts'
import { liftStore } from '../lifts/store'
import { weekDates } from '../calendar/calendar'
import { swapFocus } from '../focus'
import { dateOf, dayKey } from '../protein/protein'

function finish(all: Target[]) {
  const cardio = all.some((e) => e.finisher && e.unit === 'min')
  return cardio ? 'abs and cardio' : 'abs'
}

function summary(all: Target[]) {
  const lifts = all.filter((e) => !e.finisher)
  if (!lifts.length) return `${all.length} exercises for your waist`
  return `${lifts.length} lifts, ${lifts.reduce((n, e) => n + e.sets, 0)} sets, then ${finish(all)}`
}

export function DayScreen({ day, now, plan }: { day: number; now: number; plan?: Day }) {
  const log = liftStore.useValue()
  const next = nextWorkout(day)
  const dates = weekDates(dayKey())
  const when = `${day === now ? 'Today, ' : ''}${dateOf(dates[day - 1]).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`

  return (
    <div className="day tabbed" data-plate={plan?.plate ?? 'steel'}>
      <nav className="week" aria-label="Days of the week">
        {dayNames.map((name, i) => {
          const that = week.find((d) => d.day === i + 1)
          return (
            <a
              key={name}
              href={`#/day/${i + 1}`}
              data-plate={that?.plate ?? 'steel'}
              className={i + 1 === now ? 'now' : undefined}
              aria-current={i + 1 === day ? 'page' : undefined}
              aria-label={`${name}, ${that?.title ?? 'Rest'}${i + 1 === now ? ', today' : ''}`}
            >
              <span>{name.slice(0, 3)}</span>
              <i>{Number(dates[i].slice(8))}</i>
            </a>
          )
        })}
      </nav>

      <header className="hero">
        <p>{when}</p>
        <h1>{plan ? plan.title.split(' + ').map((part, i) => <span key={part}>{i ? `+ ${part}` : part}</span>) : <span>Rest day</span>}</h1>
        <p className="sum">
          {plan
            ? summary(plan.exercises)
            : 'Recover, or catch up on a workout you missed.'}
        </p>
        {plan && plan.weeks.length > 1 && (
          <div className="focus" role="group" aria-label="Focus of this week">
            {plan.weeks.map((w, i) => (
              <button key={w.focus} aria-pressed={plan.turn === i} onClick={() => plan.turn !== i && swapFocus()}>{w.focus} week</button>
            ))}
          </div>
        )}
      </header>

      {plan ? (
        <>
          <ol className="lifts">
            {plan.exercises.map((target, i) => {
              const e = exercise(target.id)!
              const done = setsOn(log, e.id, dayKey()).length
              const starts = i > 0 && target.finisher && !plan.exercises[i - 1]?.finisher
              return (
                <li key={e.id} className={starts ? 'finisher' : undefined}>
                  {starts && <p>Finish with {finish(plan.exercises)}</p>}
                  <a href={`#/day/${day}/${e.id}`}>
                    <span className="order">{i + 1}</span>
                    <img src={`./posters/${e.id}.webp`} alt="" width="76" height="76" loading="lazy" />
                    <span className="text">
                      <b>{e.name}</b>
                      {done ? (
                        <span className="done">{target.unit === 'min' ? 'Done today' : `${done} of ${target.sets} sets done`}</span>
                      ) : (
                        <span>{e.muscles.slice(0, 2).map((m) => m.name).join(', ')}</span>
                      )}
                    </span>
                    <span className="amount">{amount(target)}</span>
                  </a>
                </li>
              )
            })}
          </ol>
          <div className="dock above">
            <a className="go" href={`#/day/${day}/${plan.exercises[0].id}`}>Start workout</a>
          </div>
        </>
      ) : (
        <a className="next" data-plate={next.plate} href={`#/day/${next.day}`}>
          <i />
          <span>
            <b>{next.title}</b>
            <span>Next up, {dayNames[next.day - 1]}</span>
          </span>
        </a>
      )}
      <Offline />
      <Backup />
      <TabBar at="workout" />
    </div>
  )
}
