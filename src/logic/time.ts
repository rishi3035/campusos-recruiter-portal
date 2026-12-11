// Time helpers. All stored times are ISO strings in IST (+05:30).
const IST_MS = 5.5 * 3600 * 1000

export function toMs(iso: string): number { return new Date(iso).getTime() }

export function fromMs(ms: number): string {
  return new Date(ms + IST_MS).toISOString().slice(0, 19) + '+05:30'
}

export function addHours(iso: string, h: number): string { return fromMs(toMs(iso) + h * 3600 * 1000) }
export function addDays(iso: string, d: number): string { return addHours(iso, d * 24) }
export function hoursBetween(a: string, b: string): number { return (toMs(b) - toMs(a)) / 3600000 }

const dtf = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })
const tf = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })
const yf = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })
const wf = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' })

export function fmtDate(iso?: string): string { return iso ? dtf.format(new Date(iso)) : '' }
export function fmtDateY(iso?: string): string { return iso ? yf.format(new Date(iso)) : '' }
export function fmtTime(iso?: string): string { return iso ? tf.format(new Date(iso)).toUpperCase() : '' }
export function fmtDT(iso?: string): string { return iso ? `${fmtDate(iso)}, ${fmtTime(iso)} IST` : '' }
export function fmtWeekday(iso?: string): string { return iso ? wf.format(new Date(iso)) : '' }

export function relative(iso: string, now: string): string {
  const h = hoursBetween(iso, now)
  const abs = Math.abs(h)
  const fut = h < 0
  let s: string
  if (abs < 1) s = `${Math.max(1, Math.round(abs * 60))} min`
  else if (abs < 48) s = `${Math.round(abs)} h`
  else s = `${Math.round(abs / 24)} days`
  return fut ? `in ${s}` : `${s} ago`
}

export function dayKey(iso: string): string { return fromMs(toMs(iso)).slice(0, 10) }
