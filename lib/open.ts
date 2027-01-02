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

export type When = { day: number; from: string; to: string } // day: 0 Sunday ... 6 Saturday

// Open at `from` on the next such weekday and, if `to` is given, open all the way until then.
export function isOpenAt(hours: string, lat: number, lon: number, w: When): boolean {
  if (!hours) return false
  try {
    const oh = new OpeningHours(hours, { lat: String(lat), lon: String(lon), address: { country_code: 'gb', state: 'Scotland' } })
    const now = ukNow()
    const at = (t: string) => {
      const [h, m] = t.split(':').map(Number)
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((w.day - now.getDay() + 7) % 7), h, m)
    }
    const start = at(w.from)
    if (!oh.getState(start)) return false
    if (!w.to) return true
    const end = at(w.to)
    if (end <= start) end.setDate(end.getDate() + 1) // past midnight
    const change = oh.getNextChange(start, end) // the limit matters: without it, 24-hour places loop for ever
    return !change || change >= end
  } catch {
    return false
  }
}

const DAYS: Record<string, string> = { Mo: 'Mon', Tu: 'Tue', We: 'Wed', Th: 'Thu', Fr: 'Fri', Sa: 'Sat', Su: 'Sun', PH: 'Bank holidays' }
// "Mo-Sa 10:00-17:00; Su off" -> "Mon–Sat 10:00–17:00; Sun closed"
export const readable = (hours: string) =>
  hours.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DAYS[d]).replace(/\boff\b/g, 'closed')
    .replace(/00:00-24:00/g, '24 hours').replace(/-/g, '–')
