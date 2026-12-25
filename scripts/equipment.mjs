/** What you need for an exercise, from its name and from what its 3D file holds. The first match counts. */
export function gearOf(id, header) {
  const holds = header.prop ?? ''
  const stands = (header.pieces ?? []).map((p) => p[0]).concat(header.rigid ?? []).join(' ')
  if (/kettlebell/.test(`${id} ${holds}`)) return 'Kettlebell'
  if (/^suspension-/.test(id)) return 'Suspension'
  if (/(^|-)band(ed)?(-|$)/.test(id) && !/barbell/.test(id)) return 'Band'
  if (/dumbbell/.test(id)) return 'Dumbbell'
  if (/smith|treadmill|cycling|ride$|-bike|elliptical|arc-trainer|climber$|^rowing-|rowing-machine|ski-erg|leg-press|calf-press|hack-squat|pendulum|belt-squat|leg-curl$|^hamstring-curl|pec-deck|reverse-hyperextension|chest-supported-t-bar/.test(id) && !/mountain-climber|barbell|cable|slider|ball|towel|suspension/.test(id)) return 'Machine'
  if (/cable|pulldown/.test(id)) return 'Cable'
  if (/machine|hammer-strength|lever|selectorized/.test(id)) return 'Machine'
  if (/barbell|ez-bar|trap-bar|landmine|meadows/.test(id) || /^bar(-|$)/.test(holds)) return 'Barbell'
  if (/dumbbell/.test(holds)) return 'Dumbbell'
  if (/cable-column/.test(stands) || id === 'pallof-press') return 'Cable'
  if (holds || /stability-ball|slider|towel|plate|weighted|ball|rope|sled|broomstick|foam-roller|wrist-roller|body-saw|eccentric-nordic/.test(id)) return 'Other'
  return 'Body weight'
}
