const arrow = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" /></svg>

/** The round button at the top left: a link to the screen before, or an action. */
export function Back({ to, onClick }: { to: string; onClick?: never } | { to?: never; onClick: () => void }) {
  return to ? <a className="round-back" href={to} aria-label="Back">{arrow}</a> : <button type="button" className="round-back" aria-label="Back" onClick={onClick}>{arrow}</button>
}
