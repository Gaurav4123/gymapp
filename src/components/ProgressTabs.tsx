export function ProgressTabs({ at }: { at: 'calendar' | 'strength' }) {
  return (
    <nav className="switch" aria-label="Progress">
      <a href="#/progress" aria-current={at === 'calendar' ? 'page' : undefined}>Calendar</a>
      <a href="#/progress/strength" aria-current={at === 'strength' ? 'page' : undefined}>Strength</a>
    </nav>
  )
}
