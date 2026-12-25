import { shiftDate, weekDates } from '../calendar/calendar'
import { Backup } from '../components/Backup'
import { finish, Lifts } from '../components/Lifts'
import { Remind } from '../components/Remind'
import { Offline } from '../components/Offline'
import { TabBar } from '../components/TabBar'
import { dayNames } from '../data'
import { longDate } from '../dates'
import { finisherStart, type Workout, workoutOn } from '../plan/plan'
import { usePlan } from '../plan/store'

function summary({ exercises, focus }: Workout) {
  const lifts = exercises.slice(0, finisherStart(exercises))
  const sets = lifts.reduce((n, e) => n + e.sets, 0)
  const end = finish(exercises.slice(lifts.length))
  if (!lifts.length) return `${exercises.length} exercises`
  return `${focus ? `${focus} week: ` : ''}${lifts.length} lifts, ${sets} sets${end ? `, then ${end}` : ''}`
}

export function DayScreen({ date, today }: { date: string; today: string }) {
  const plan = usePlan()
  const workout = workoutOn(plan, date)
  const next = [1, 2, 3, 4, 5, 6, 7].map((i) => workoutOn(plan, shiftDate(date, i))).find((w) => w)

  return (
    <div className="day tabbed" data-plate={workout?.plate ?? 'steel'}>
      <nav className="week" aria-label="Days of the week">
        {weekDates(date).map((d, i) => {
          const that = workoutOn(plan, d)
          return (
            <a key={d} href={`#/${d}`} data-plate={that?.plate ?? 'steel'} className={d === today ? 'now' : undefined} aria-current={d === date ? 'page' : undefined} aria-label={`${longDate(d)}, ${that?.title ?? 'Rest'}`}>
              <span>{dayNames[i].slice(0, 3)}</span>
              <i>{Number(d.slice(8))}</i>
            </a>
          )
        })}
      </nav>

      <header className="hero">
        <div className="when">
          <p>{date === today && 'Today, '}{longDate(date)}</p>
          {date !== today && <a className="pill" href="#/" aria-label="Back to today">Today</a>}
          <a href={`#/${shiftDate(date, -7)}`} aria-label="Week before">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <a href={`#/${shiftDate(date, 7)}`} aria-label="Week after">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </a>
        </div>
        <h1>{(workout?.title ?? 'Rest day').split(' + ').map((part, i) => <span key={i}>{i ? `+ ${part}` : part}</span>)}</h1>
        <p className="sum">{!workout ? 'Recover, or catch up on a workout you missed.' : workout.exercises.length ? summary(workout) : 'No exercises yet.'}</p>
        <a className="link" href={`#/${date}/edit`}>{workout ? 'Change this workout' : 'Add a workout'}</a>
      </header>
      <Remind today={today} />

      {workout && workout.exercises.length > 0 && (
        <>
          <Lifts workout={workout} />
          <div className="dock above">
            <a className="go" href={`#/${date}/${workout.exercises[0].id}`}>Start workout</a>
          </div>
        </>
      )}
      {!workout && next && (
        <a className="next" data-plate={next.plate} href={`#/${next.date}`}>
          <i />
          <span>
            <b>{next.title}</b>
            <span>Next up, {longDate(next.date)}</span>
          </span>
        </a>
      )}
      <Offline />
      <Backup />
      <TabBar at="workout" />
    </div>
  )
}
