import OpeningHours from 'opening_hours'

// opening_hours reads the clock in local time, so hand it UK wall-clock time
// even when the visitor is in Austin or Singapore.
function ukNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)]))
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute)
}

export function isOpen(hours: string, lat: number, lon: number): boolean | null {
  if (!hours) return null
  try {
    const oh = new OpeningHours(hours, { lat: String(lat), lon: String(lon), address: { country_code: 'gb', state: 'Scotland' } })
    return oh.getState(ukNow())
  } catch {
    return null
  }
}
