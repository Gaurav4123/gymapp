export function TabBar({ at }: { at: 'workout' | 'progress' | 'protein' }) {
  return (
    <nav className="tabs" aria-label="Sections">
      <a href="#/" aria-current={at === 'workout' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6v12M4 9v6M17 6v12M20 9v6M7 12h10" /></svg>
        Workout
      </a>
      <a href="#/progress" aria-current={at === 'progress' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4" /></svg>
        Progress
      </a>
      <a href="#/protein" aria-current={at === 'protein' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-3.500 0-6.500 5-6.500 10a6.500 6.500 0 0 0 13 0c0-5-3-10-6.500-10z" /></svg>
        Protein
      </a>
    </nav>
  )
}
