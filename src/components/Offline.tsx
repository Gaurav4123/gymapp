import { useOffline } from '../offline'

const texts = {
  saving: 'Saving for use without internet. Keep the app open.',
  saved: 'Saved. Works without internet.',
  failed: 'Not saved for offline use. Open the app again with internet.',
}

export function Offline() {
  const state = useOffline()
  if (state === 'none') return null
  return <p className="offline" role="status">{texts[state]}</p>
}
