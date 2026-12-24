import { useEffect, useRef, useState } from 'react'
import type { Exercise } from '../data'
import { ExercisePlayer, type Mistake } from '../player'

export interface Shown {
  mistake: Mistake | null
  wrong: boolean
}

interface Props {
  exercise: Exercise
  shown: Shown
  onShown: (shown: Shown) => void
  muscle: number
  onMuscle: (muscle: number) => void
}

const speeds = [1, 0.5, 0.25]

/**
 * One player for the whole app. iPhones allow only a few 3D canvases, and this way
 * the body and the machines stay in memory when you go to the next exercise.
 */
let shared: { canvas: HTMLCanvasElement; player: ExercisePlayer } | undefined
let onFrame = (_: number) => {}
let onPick = (_: number) => {}

function stage() {
  if (!shared) {
    const canvas = document.createElement('canvas')
    const player = new ExercisePlayer(canvas, {
      data: './data',
      accent: 0xf0452f,
      onFrame: (frame) => onFrame(frame),
      onMuscle: (muscle) => onPick(muscle),
    })
    shared = { canvas, player }
    if (import.meta.env.DEV) Object.assign(window, { player })
  }
  return shared
}

export function Stage({ exercise, shown, onShown, muscle, onMuscle }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    let left = false
    let current: ReturnType<typeof stage>
    setState('loading')
    try {
      current = stage()
    } catch (error) {
      console.error(error)
      setState('failed')
      return
    }
    const { canvas, player } = current
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `${exercise.name} in 3D. Drag to turn, pinch to zoom.`)
    canvas.style.visibility = 'hidden'
    box.current!.prepend(canvas)
    onFrame = (frame) => {
      if (range.current) range.current.value = String(frame)
    }
    player.speed = 1
    player.play()
    player
      .load(exercise.id, 'male', exercise.muscles.map((m) => m.share))
      .then((done) => {
        if (left || !done) return
        canvas.style.visibility = ''
        setState('ready')
      })
      .catch((error) => {
        if (left) return
        console.error(error)
        setState('failed')
      })
    return () => {
      left = true
      onFrame = () => {}
      player.pause()
      canvas.remove()
    }
  }, [exercise, attempt])

  useEffect(() => {
    onPick = (hit) => {
      if (!shown.mistake) onMuscle(hit === muscle ? 0 : hit)
    }
  }, [shown, muscle, onMuscle])

  useEffect(() => {
    if (state === 'ready') shared?.player.select(muscle)
  }, [state, muscle])

  useEffect(() => {
    if (state === 'ready') shared?.player.compare(shown.mistake, shown.wrong)
  }, [state, shown])

  const ready = state === 'ready'
  const toggle = () => {
    const player = shared!.player
    if (playing) player.pause()
    else player.play()
    setPlaying(!playing)
  }
  const label = exercise.mistakes.find((m) => m.id === shown.mistake?.id)?.label

  return (
    <div className="stage" ref={box}>
      {state === 'loading' && <p className="status" role="status">Loading 3D model</p>}
      {state === 'failed' && (
        <div className="status" role="alert">
          <p>The 3D model did not load. Check your connection.</p>
          <button onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </div>
      )}
      <p className="verdict" data-wrong={shown.wrong} aria-live="polite">{shown.wrong && label}</p>
      {new URLSearchParams(location.search).has('fps') && <Fps />}
      <div className="controls">
        <button className="round" onClick={toggle} disabled={!ready} aria-label={playing ? 'Pause' : 'Play'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path className="fill" d={playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5l11 7-11 7z'} /></svg>
        </button>
        <input
          ref={range}
          type="range"
          min="0"
          max={exercise.frames - 1}
          defaultValue="0"
          disabled={!ready}
          aria-label="Position in the movement"
          onInput={(event) => {
            shared!.player.pause()
            setPlaying(false)
            shared!.player.seek(Number(event.currentTarget.value))
          }}
        />
        <button
          className="speed"
          disabled={!ready}
          aria-label={`Speed ${speed}×, tap to change`}
          onClick={() => {
            const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
            shared!.player.speed = next
            setSpeed(next)
          }}
        >
          {speed}×
        </button>
        <div className="form" role="group" aria-label="Form to show">
          <button aria-pressed={!shown.wrong} disabled={!ready} onClick={() => onShown({ mistake: shown.wrong ? shown.mistake : null, wrong: false })}>
            Correct
          </button>
          <button className="bad" aria-pressed={shown.wrong} disabled={!ready} onClick={() => onShown({ mistake: shown.mistake ?? exercise.mistakes[0], wrong: true })}>
            Wrong
          </button>
        </div>
      </div>
    </div>
  )
}

/** Frames per second, shown when the address has ?fps. For testing on a phone. */
function Fps() {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    let raf = 0
    let count = 0
    let since = performance.now()
    const tick = (time: number) => {
      count++
      if (time - since >= 1000) {
        setFps(Math.round((1000 * count) / (time - since)))
        count = 0
        since = time
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <output className="fps">{fps} fps</output>
}
