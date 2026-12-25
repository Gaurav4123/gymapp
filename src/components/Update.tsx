import { useUpdated } from '../offline'

export function Update() {
  if (!useUpdated()) return null
  return (
    <div className="toast update" role="status">
      New version ready
      <button onClick={() => location.reload()}>Update</button>
    </div>
  )
}
