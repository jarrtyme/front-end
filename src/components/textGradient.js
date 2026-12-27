export const defaultGradient = '105,#1245ae,#8146bc,#ba315d'

export function gradientStyle(value) {
  if (value === 'brand') value = defaultGradient
  if (!/^(?:[0-9]{1,3})(?:,#[0-9a-f]{6}){2,3}$/i.test(value)) return
  const [angle, start, middle, end] = value.split(',')
  if (Number(angle) > 360) return
  const stops = end ? [start, middle + ' 55%', end] : [start, middle]
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`
}
